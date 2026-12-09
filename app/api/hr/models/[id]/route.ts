import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from "@/lib/rbac/permissionGuard";
import { getCompanyId } from "@/lib/company/companyFilter";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const rbacGuard = await requirePermission("EMPLOYEE_MANAGE");
  if (rbacGuard) return rbacGuard;

  try {
    const { id } = await context.params;
    const data = await request.json();
    const companyId = await getCompanyId();
    if (!companyId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const existing = await prisma.modelTalent.findFirst({
      where: { id, companyId },
    });
    if (!existing) return NextResponse.json({ error: 'Model talent not found' }, { status: 404 });

    const nameParts = data.name ? data.name.trim().split(' ') : null;
    const firstName = nameParts ? nameParts[0] : (data.firstName !== undefined ? data.firstName : existing.firstName);
    const lastName = nameParts ? nameParts.slice(1).join(' ') : (data.lastName !== undefined ? data.lastName : existing.lastName);
    const fullName = data.name !== undefined ? data.name.trim() : `${firstName} ${lastName}`.trim();

    const updated = await prisma.modelTalent.update({
      where: { id },
      data: {
        name: fullName,
        firstName,
        lastName,
        email: data.email !== undefined ? data.email.trim().toLowerCase() : existing.email,
        phone: data.phone !== undefined ? (data.phone || null) : existing.phone,
        agency: data.agency !== undefined ? data.agency : existing.agency,
        category: data.category !== undefined ? data.category : existing.category,
        rate: data.rate !== undefined ? Number(data.rate) : existing.rate,
        height: data.height !== undefined ? (data.height || null) : existing.height,
        measurements: data.measurements !== undefined ? (data.measurements || null) : existing.measurements,
        gender: data.gender !== undefined ? data.gender : existing.gender,
        compCardUrl: (data.compCardUrl !== undefined || data.portfolioUrl !== undefined)
          ? ((data.compCardUrl ?? data.portfolioUrl) || null)
          : existing.compCardUrl,
        notes: data.notes !== undefined ? (data.notes || null) : existing.notes,
        status: data.status !== undefined ? String(data.status).toUpperCase() : existing.status,
      },
    });

    return NextResponse.json({
      id: updated.id,
      modelCode: updated.modelCode,
      name: updated.name,
      email: updated.email,
      phone: updated.phone || '',
      agency: updated.agency,
      category: updated.category,
      rate: Number(updated.rate) || 0,
      height: updated.height || '',
      measurements: updated.measurements || '',
      gender: updated.gender,
      compCardUrl: updated.compCardUrl || '',
      portfolioUrl: updated.compCardUrl || '',
      status: updated.status,
      notes: updated.notes || '',
    });
  } catch (error) {
    console.error('Failed to update model talent:', error);
    return NextResponse.json({ error: 'Failed to update model talent' }, { status: 500 });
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
    const companyId = await getCompanyId();
    if (!companyId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const existing = await prisma.modelTalent.findFirst({
      where: { id, companyId },
    });
    if (!existing) return NextResponse.json({ error: 'Model talent not found' }, { status: 404 });

    await prisma.modelTalent.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: 'Model talent deleted successfully' });
  } catch (error) {
    console.error('Failed to delete model talent:', error);
    return NextResponse.json({ error: 'Failed to delete model talent' }, { status: 500 });
  }
}
