import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from "@/lib/rbac/permissionGuard";
import { getCompanyId } from "@/lib/company/companyFilter";

function formatModelTalent(m: any) {
  return {
    id: m.id,
    modelCode: m.modelCode,
    name: m.name,
    firstName: m.firstName,
    lastName: m.lastName,
    email: m.email,
    phone: m.phone || '',
    agency: m.agency || 'Independent Talent',
    category: m.category || 'Commercial Model',
    rate: Number(m.rate) || 0,
    height: m.height || "5'8\"",
    measurements: m.measurements || '',
    gender: m.gender || 'Female',
    compCardUrl: m.compCardUrl || '',
    portfolioUrl: m.compCardUrl || '',
    status: (m.status || 'ACTIVE').toUpperCase(),
    notes: m.notes || '',
    joinedAt: m.joinedAt ? m.joinedAt.toISOString() : m.createdAt.toISOString(),
    createdAt: m.createdAt.toISOString(),
  };
}

export async function GET() {
  const rbacGuard = await requirePermission("EMPLOYEE_VIEW");
  if (rbacGuard) return rbacGuard;

  try {
    const companyId = await getCompanyId();
    if (!companyId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const models = await prisma.modelTalent.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(models.map(formatModelTalent));
  } catch (error) {
    console.error('Failed to fetch models:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const rbacGuard = await requirePermission("EMPLOYEE_MANAGE");
  if (rbacGuard) return rbacGuard;

  try {
    const data = await request.json();
    const companyId = await getCompanyId();
    if (!companyId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const fullName = (data.name || '').trim();
    if (!fullName) {
      return NextResponse.json({ error: 'Model talent name is required' }, { status: 400 });
    }

    const nameParts = fullName.split(' ');
    const firstName = data.firstName || nameParts[0] || 'Model';
    const lastName = data.lastName || nameParts.slice(1).join(' ') || 'Talent';
    const email = (data.email || `model.${Date.now()}@shohoj.local`).trim().toLowerCase();
    const agency = (data.agency || 'Independent Talent').trim();
    const category = (data.category || 'Commercial Model').trim();
    const rate = Number(data.rate) || 0;
    const height = (data.height || '').trim();
    const measurements = (data.measurements || '').trim();
    const gender = data.gender || 'Female';
    const compCardUrl = (data.compCardUrl || data.portfolioUrl || '').trim();
    const notes = (data.notes || '').trim();
    const status = (data.status || 'ACTIVE').toUpperCase();
    const modelCode = `MDL-${Date.now().toString().slice(-6)}`;

    const created = await prisma.modelTalent.create({
      data: {
        modelCode,
        name: fullName,
        firstName,
        lastName,
        email,
        phone: data.phone || null,
        agency,
        category,
        rate,
        height: height || null,
        measurements: measurements || null,
        gender,
        compCardUrl: compCardUrl || null,
        notes: notes || null,
        status,
        joinedAt: data.joinedAt ? new Date(data.joinedAt) : new Date(),
        companyId,
      },
    });

    return NextResponse.json(formatModelTalent(created), { status: 201 });
  } catch (error: any) {
    console.error('Failed to create model:', error);
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'A model with this email already exists' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Failed to create model' }, { status: 500 });
  }
}
