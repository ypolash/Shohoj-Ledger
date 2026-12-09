import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";
import { getCompanyId } from "@/lib/company/companyFilter";
import { requirePermission } from "@/lib/rbac/permissionGuard";
import { verifyOwnership } from "@/lib/company/verifyOwnership";

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  try {
    const companyId = await getCompanyId();
    if (!companyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rbacGuard = await requirePermission("VIEW_PROJECTS");
    if (rbacGuard) return rbacGuard;

    const project = await (prisma.project as any).findFirst({
      where: { id: params.id, companyId },
      include: {
        manager: { select: { id: true, firstName: true, lastName: true } },
        lead: { select: { id: true, companyName: true, contactPerson: true } },
        teamMembers: { select: { id: true, firstName: true, lastName: true, email: true, designation: true, employmentType: true, basicSalary: true } },
        projectEmployees: {
          include: {
            employee: {
              select: { id: true, firstName: true, lastName: true, email: true, designation: true, employmentType: true, basicSalary: true }
            }
          }
        },
        payments: {
          orderBy: { createdAt: 'desc' }
        },
        tasks: {
          include: {
            employee: { select: { firstName: true, lastName: true } }
          }
        },
        activities: {
          orderBy: { createdAt: 'desc' },
          include: {
            performedBy: { select: { id: true, name: true, image: true } }
          }
        }
      }
    });

    if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    // Fetch custom cost expenses for this project
    const expenses = await prisma.expense.findMany({
      where: { projectId: params.id, companyId, category: "Project Custom Cost" },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({
      project: {
        ...project,
        expenses
      }
    });
  } catch (error) {
    console.error("GET Project Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(req: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  try {

        const ownershipGuard = await verifyOwnership("project", params.id);
        if (ownershipGuard) return ownershipGuard;

    const companyId = await getCompanyId();
    const session = await getSession();
    if (!companyId || !session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rbacGuard = await requirePermission("EDIT_PROJECTS");
    if (rbacGuard) return rbacGuard;

    const body = await req.json();
    const projectId = params.id;

    const existingProject = await prisma.project.findFirst({
      where: { id: projectId, companyId },
      include: { teamMembers: true }
    });

    if (!existingProject) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    const updateData: any = {};
    const activitiesToLog: any[] = [];

    const trackChange = (field: string, newValue: any, oldValue: any, type: string) => {
      if (newValue !== undefined && newValue !== oldValue) {
        updateData[field] = newValue;
        activitiesToLog.push({
          type,
          description: `Changed ${field}`,
          oldValue: String(oldValue || ""),
          newValue: String(newValue || "")
        });
      }
    };

    let cleanManagerId: string | null | undefined = undefined;
    if (body.managerId !== undefined) {
      const trimmed = typeof body.managerId === "string" ? body.managerId.trim() : null;
      if (trimmed) {
        const emp = await prisma.employee.findFirst({ where: { id: trimmed, companyId } });
        cleanManagerId = emp ? emp.id : null;
      } else {
        cleanManagerId = null;
      }
      trackChange("managerId", cleanManagerId, existingProject.managerId, "PROJECT_UPDATED");
    }

    const fieldsToTrack = ["name", "description", "category", "priority", "status", "clientName", "clientPhone", "leadId", "estimatedBudget", "actualCost", "progress"];
    fieldsToTrack.forEach(f => {
      if (body[f] !== undefined && body[f] !== existingProject[f as keyof typeof existingProject]) {
        updateData[f] = body[f];
        if (f === "status") {
          activitiesToLog.push({
            type: "PROJECT_STATUS_CHANGED",
            description: `Project status changed from ${existingProject.status || 'Draft'} to ${body[f]}`,
            oldValue: String(existingProject.status || ""),
            newValue: String(body[f])
          });
        } else if (!activitiesToLog.find(a => a.type === "PROJECT_UPDATED")) {
          activitiesToLog.push({ type: "PROJECT_UPDATED", description: "Project details updated" });
        }
      }
    });

    // Auto-sync status and progress if marking Completed
    if (body.status === "Completed" && body.progress === undefined && existingProject.progress !== 100) {
      updateData.progress = 100;
    } else if (body.progress !== undefined && Number(body.progress) === 100 && !body.status && existingProject.status !== "Completed") {
      updateData.status = "Completed";
    }

    if (body.projectCode !== undefined) {
      const nextCode = typeof body.projectCode === "string" ? body.projectCode.trim() : "";
      if (!nextCode) {
        return NextResponse.json({ error: "Project Code cannot be empty." }, { status: 400 });
      }
      if (nextCode.toLowerCase() !== (existingProject.projectCode || "").toLowerCase()) {
        const refDate = (body.startDate ? new Date(body.startDate) : existingProject.startDate) || existingProject.createdAt;
        const monthStart = new Date(refDate.getFullYear(), refDate.getMonth(), 1);
        const monthEnd = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 1);
        const dup = await prisma.project.findFirst({
          where: {
            id: { not: projectId },
            companyId,
            projectCode: { equals: nextCode, mode: "insensitive" },
            OR: [
              { startDate: { gte: monthStart, lt: monthEnd } },
              { startDate: null, createdAt: { gte: monthStart, lt: monthEnd } },
            ],
          },
        });
        if (dup) {
          const monthLabel = refDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
          return NextResponse.json(
            { error: `A project with code "${nextCode}" already exists for ${monthLabel}.` },
            { status: 400 }
          );
        }
        trackChange("projectCode", nextCode, existingProject.projectCode, "PROJECT_UPDATED");
      }
    }

    if (body.startDate !== undefined) updateData.startDate = body.startDate ? new Date(body.startDate) : null;
    if (body.endDate !== undefined) updateData.endDate = body.endDate ? new Date(body.endDate) : null;
    if (body.expectedShootingDate !== undefined) updateData.expectedShootingDate = body.expectedShootingDate ? new Date(body.expectedShootingDate) : null;
    if (body.expectedEditingDate !== undefined) updateData.expectedEditingDate = body.expectedEditingDate ? new Date(body.expectedEditingDate) : null;
    if (body.tags !== undefined) updateData.tags = body.tags;
    if (body.teamMemberIds !== undefined) {
      updateData.teamMembers = { set: body.teamMemberIds.map((id: string) => ({ id })) };
      activitiesToLog.push({ type: "PROJECT_UPDATED", description: "Team members updated" });
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json({ message: "No changes detected", project: existingProject });
    }

    const performingUser = await prisma.user.findUnique({ where: { id: session.user.id } });
    if (performingUser) {
      activitiesToLog.forEach(a => {
        a.companyId = companyId;
        a.projectId = projectId;
        a.performedById = session.user.id;
      });
    } else {
      activitiesToLog.length = 0;
    }

    const updatedProject = await prisma.$transaction(async (tx) => {
      const p = await tx.project.update({
        where: { id: projectId },
        data: updateData
      });

      if (activitiesToLog.length > 0) {
        await tx.projectActivity.createMany({ data: activitiesToLog });
      }

      // -------------------------------------------------------------
      // NOTIFICATIONS: Notify NEW manager and NEW team members of assignment
      // -------------------------------------------------------------
      const newlyAssignedEmployeeIds = new Set<string>();
      
      // If manager changed
      if (body.managerId && body.managerId !== existingProject.managerId) {
        newlyAssignedEmployeeIds.add(body.managerId);
      }

      // If team members changed, find newly added ones
      if (body.teamMemberIds && Array.isArray(body.teamMemberIds)) {
        const oldTeamMemberIds = new Set(existingProject.teamMembers.map(m => m.id));
        body.teamMemberIds.forEach((id: string) => {
          if (!oldTeamMemberIds.has(id)) {
            newlyAssignedEmployeeIds.add(id);
          }
        });
      }

      if (newlyAssignedEmployeeIds.size > 0) {
        const employeesToNotify = await tx.employee.findMany({
          where: { id: { in: Array.from(newlyAssignedEmployeeIds) }, companyId, userId: { not: null } },
          select: { userId: true, id: true }
        });

        if (employeesToNotify.length > 0) {
          const notifications = employeesToNotify.map(emp => ({
            companyId,
            userId: emp.userId!,
            title: "Project Assignment",
            message: `You have been added to project: ${p.name}`,
            category: "SYSTEM",
            priority: "NORMAL",
            status: "UNREAD",
            link: `/erp/projects/${p.id}`
          }));
          await tx.notification.createMany({ data: notifications });
        }
      }

      return p;
    });

    return NextResponse.json({ project: updatedProject });
  } catch (error) {
    console.error("PATCH Project Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: Request, context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  try {

        const ownershipGuard = await verifyOwnership("project", params.id);
        if (ownershipGuard) return ownershipGuard;

    const companyId = await getCompanyId();
    if (!companyId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rbacGuard = await requirePermission("DELETE_PROJECTS");
    if (rbacGuard) return rbacGuard;

    const existing = await prisma.project.findFirst({
      where: { id: params.id, companyId }
    });
    if (!existing) return NextResponse.json({ error: "Project not found" }, { status: 404 });

    await prisma.project.delete({
      where: { id: params.id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE Project Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
