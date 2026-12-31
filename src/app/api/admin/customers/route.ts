import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
  const customers = await prisma.customer.findMany({
    include: { users: { select: { id: true, email: true, fullName: true, active: true, createdAt: true } }, _count: { select: { orders: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json(customers);
}
