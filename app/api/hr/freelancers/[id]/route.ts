import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from "@/lib/rbac/permissionGuard";
import { withCompany } from "@/lib/company/companyFilter";

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const rbacGuard = await requirePermission("EMPLOYEE_MANAGE");
  if (rbacGuard) return rbacGuard;

  try {
    const { id } = await context.params;
    const data = await request.json();
    const companyFilter = await withCompany(false);

    const existing = await prisma.freelancer.findFirst({
      where: { id, ...companyFilter },
    });
    if (!existing) return NextResponse.json({ error: 'Freelancer not found' }, { status: 404 });

    const nameParts = data.name ? data.name.trim().split(' ') : null;
    const firstName = nameParts ? nameParts[0] : (data.firstName !== undefined ? data.firstName : existing.firstName);
    const lastName = nameParts ? nameParts.slice(1).join(' ') : (data.lastName !== undefined ? data.lastName : existing.lastName);
    const fullName = data.name !== undefined ? data.name.trim() : `${firstName} ${lastName}`.trim();

    const skills = data.skills !== undefined
      ? (Array.isArray(data.skills) ? data.skills : String(data.skills).split(',').map((s: string) => s.trim()).filter(Boolean))
      : existing.skills;

    const updated = await prisma.freelancer.update({
      where: { id },
      data: {
        name: fullName,
        firstName,
        lastName,
        email: data.email !== undefined ? data.email.trim().toLowerCase() : existing.email,
        phone: data.phone !== undefined ? (data.phone || null) : existing.phone,
        address: data.address !== undefined ? (data.address || null) : existing.address,
        role: data.role || data.designation || existing.role,
        rate: data.rate !== undefined ? Number(data.rate) : existing.rate,
        status: data.status !== undefined ? String(data.status).toUpperCase() : existing.status,
        skills,
        portfolioUrl: data.portfolioUrl !== undefined ? (data.portfolioUrl || null) : existing.portfolioUrl,
        notes: data.notes !== undefined ? (data.notes || null) : existing.notes,
      },
    });

    return NextResponse.json({
      id: updated.id,
      freelancerCode: updated.freelancerCode,
      name: updated.name,
      email: updated.email,
      phone: updated.phone || '',
      address: updated.address || '',
      role: updated.role,
      rate: Number(updated.rate) || 0,
      status: updated.status,
      skills: updated.skills,
      portfolioUrl: updated.portfolioUrl || '',
      notes: updated.notes || '',
    });
  } catch (error) {
    console.error('Failed to update freelancer:', error);
    return NextResponse.json({ error: 'Failed to update freelancer' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const rbacGuard = await requirePermission("EMPLOYEE_MANAGE");
  if (rbacGuard) return rbacGuard;

  try {
    const { id } = await context.params;
    const companyFilter = await withCompany(false);

    const existing = await prisma.freelancer.findFirst({
      where: { id, ...companyFilter },
    });
    if (!existing) return NextResponse.json({ error: 'Freelancer not found' }, { status: 404 });

    await prisma.freelancer.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Freelancer deleted successfully' });
  } catch (error) {
    console.error('Failed to delete freelancer:', error);
    return NextResponse.json({ error: 'Failed to delete freelancer' }, { status: 500 });
  }
}
