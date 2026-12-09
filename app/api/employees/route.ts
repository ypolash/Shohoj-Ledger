import { withCompany, getCompanyId } from "@/lib/company/companyFilter";
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';

import { requirePermission } from "@/lib/rbac/permissionGuard";
import { isRegularStaff, STAFF_PRISMA_EXCLUDE } from "@/lib/staff/staffFilter";

export async function GET(req: Request) {
  const rbacGuard = await requirePermission("EMPLOYEE_VIEW");
  if (rbacGuard) return rbacGuard;

  try {
    const referer = req.headers.get("referer") || "";
    const systemSource = referer.includes("/erp") ? "ERP" : "LEGACY";
    
    const companyId = await getCompanyId();
    if (!companyId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const whereClause: any = { companyId, ...STAFF_PRISMA_EXCLUDE };

    let employees = await prisma.employee.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      include: {
        departmentRef: true,
        designationRef: true,
        reportingManager: true,
        workShift: true,
        profile: true,
      }
    });

    // If company has no employee profiles yet, auto-sync/ensure the Owner has an employee record
    if (employees.length === 0) {
      try {
        const ownerUser = await prisma.user.findFirst({
          where: { companyId, role: { in: ["Owner", "Admin", "SuperAdmin"] } }
        });
        if (ownerUser) {
          const nameParts = (ownerUser.name || "Company Owner").trim().split(" ");
          const firstName = nameParts[0] || "Owner";
          const lastName = nameParts.slice(1).join(" ") || "(Founder)";
          const ownerEmpId = `EMP-${ownerUser.id.slice(0, 4).toUpperCase()}`;

          const newOwnerEmp = await prisma.employee.create({
            data: {
              companyId,
              employeeId: ownerEmpId,
              firstName,
              lastName,
              email: ownerUser.email,
              designation: "Managing Director / Owner",
              department: "Executive Management",
              employmentType: "Full-Time",
              employmentStatus: "Active",
              basicSalary: 0,
              joinDate: new Date(),
              userId: ownerUser.id,
              systemSource: "ERP",
              password: "SSO_USER_ACCOUNT",
            },
            include: {
              departmentRef: true,
              designationRef: true,
              reportingManager: true,
              workShift: true,
              profile: true,
            }
          });
          employees = [newOwnerEmp as any];
        }
      } catch (ownerEmpErr) {
        console.warn("Auto-sync owner employee non-fatal warning:", ownerEmpErr);
      }
    }

    const regularStaff = employees.filter(e => isRegularStaff(e));
    return NextResponse.json(JSON.parse(JSON.stringify(regularStaff)));
  } catch (error) {
    console.error('Failed to fetch employees:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const rbacGuard = await requirePermission("EMPLOYEE_MANAGE");
  if (rbacGuard) return rbacGuard;

  try {
    const data = await request.json();

    const empTypeLower = String(data.employmentType || '').toLowerCase().trim();
    if (['freelance', 'freelancer', 'model', 'talent'].includes(empTypeLower)) {
      return NextResponse.json(
        { error: 'Models and Freelancers are not employees. Use /api/hr/models or /api/hr/freelancers instead.' },
        { status: 400 }
      );
    }
    
    const isProjectBased = data.employmentType === 'Project-Based';
    if (!data.firstName || !data.lastName || !data.email || !data.designation || !data.password) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }
    if (!isProjectBased && (data.basicSalary === undefined || data.basicSalary === null || data.basicSalary === '')) {
      return NextResponse.json({ error: 'Basic salary is required for salaried employees' }, { status: 400 });
    }

    const companyId = await getCompanyId();
    if (!companyId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Validate relational IDs if present
    if (data.departmentId) {
      const dept = await prisma.department.findFirst({ where: { id: data.departmentId, companyId } });
      if (!dept) return NextResponse.json({ error: 'Invalid department or cross-tenant reference' }, { status: 403 });
    }
    if (data.designationId) {
      const desig = await prisma.designation.findFirst({ where: { id: data.designationId, companyId } });
      if (!desig) return NextResponse.json({ error: 'Invalid designation or cross-tenant reference' }, { status: 403 });
    }
    if (data.reportingManagerId) {
      const mgr = await prisma.employee.findFirst({ where: { id: data.reportingManagerId, companyId } });
      if (!mgr) return NextResponse.json({ error: 'Invalid manager or cross-tenant reference' }, { status: 403 });
    }

    // Auto-generate employeeId to avoid conflicts from deleted rows
    const employeeId = `EMP-${Date.now().toString().slice(-6)}`;

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const referer = request.headers.get("referer") || "";
    const systemSource = referer.includes("/erp") ? "ERP" : "LEGACY";

    const employee = await prisma.employee.create({
      data: {
        employeeId,
        password: hashedPassword,
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone || null,
        designation: data.designation,
        department: data.department || null,
        joinDate: data.joinDate ? new Date(data.joinDate) : new Date(),
        basicSalary: Number(data.basicSalary) || 0,
        employmentType: data.employmentType || (isProjectBased ? 'Project-Based' : 'Full-Time'),
        employmentStatus: data.employmentStatus || 'Probation',
        companyId, // SECURITY HOTFIX: Tenant enforcement
        ...(data.departmentId && { departmentId: data.departmentId }),
        ...(data.designationId && { designationId: data.designationId }),
        ...(data.reportingManagerId && { reportingManagerId: data.reportingManagerId }),
        systemSource
      }
    });

    return NextResponse.json(JSON.parse(JSON.stringify(employee)), { status: 201 });
  } catch (error: any) {
    console.error('Failed to create employee:', error);
    if (error.code === 'P2002') {
      return NextResponse.json({ error: `Unique constraint failed on: ${error.meta?.target?.join(', ')}` }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || 'Failed to create employee' }, { status: 500 });
  }
}
