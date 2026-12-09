import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requirePermission } from "@/lib/rbac/permissionGuard";
import { withCompany, getCompanyId } from "@/lib/company/companyFilter";

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function formatFreelancer(f: any) {
  return {
    id: f.id,
    freelancerCode: f.freelancerCode,
    name: f.name,
    firstName: f.firstName,
    lastName: f.lastName,
    email: f.email,
    phone: f.phone || '',
    address: f.address || '',
    role: f.role || 'Freelancer',
    department: f.department || 'Freelance',
    rate: Number(f.rate) || 0,
    status: (f.status || 'ACTIVE').toUpperCase(),
    skills: Array.isArray(f.skills) && f.skills.length > 0 ? f.skills : ['Video Editing', 'Color Grading'],
    portfolioUrl: f.portfolioUrl || '',
    notes: f.notes || '',
    activeProjectsCount: 0,
    joinedAt: f.joinedAt ? f.joinedAt.toISOString() : f.createdAt.toISOString(),
    createdAt: f.createdAt.toISOString(),
  };
}

export async function GET() {
  const rbacGuard = await requirePermission("EMPLOYEE_VIEW");
  if (rbacGuard) return rbacGuard;

  try {
    const companyFilter = await withCompany(false);

    const freelancers = await prisma.freelancer.findMany({
      where: { ...companyFilter },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(freelancers.map(formatFreelancer));
  } catch (error) {
    console.error('Failed to fetch freelancers:', error);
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
      return NextResponse.json({ error: 'Freelancer name is required' }, { status: 400 });
    }

    const nameParts = fullName.split(' ');
    const firstName = data.firstName || nameParts[0] || 'Freelancer';
    const lastName = data.lastName || nameParts.slice(1).join(' ') || '';
    const email = (data.email || `freelance.${Date.now()}@shohoj.local`).trim().toLowerCase();
    const role = data.role || data.designation || 'Freelance Video Editor';
    const rate = Number(data.rate) || 0;
    const skills = Array.isArray(data.skills)
      ? data.skills
      : (data.skills ? String(data.skills).split(',').map((s: string) => s.trim()).filter(Boolean) : ['Video Editing']);
    const portfolioUrl = (data.portfolioUrl || '').trim();
    const notes = (data.notes || '').trim();
    const address = (data.address || '').trim();
    const phone = (data.phone || '').trim();
    const status = (data.status || 'ACTIVE').toUpperCase();
    const freelancerCode = `FL-${Date.now().toString().slice(-6)}`;

    const created = await prisma.freelancer.create({
      data: {
        freelancerCode,
        name: fullName,
        firstName,
        lastName,
        email,
        phone: phone || null,
        address: address || null,
        role,
        department: 'Freelance',
        rate,
        skills,
        portfolioUrl: portfolioUrl || null,
        notes: notes || null,
        status,
        joinedAt: data.joinedAt ? new Date(data.joinedAt) : new Date(),
        companyId,
      },
    });

    return NextResponse.json(formatFreelancer(created), { status: 201 });
  } catch (error: any) {
    console.error('Failed to create freelancer:', error);
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'A freelancer with this email already exists' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Failed to create freelancer' }, { status: 500 });
  }
}
