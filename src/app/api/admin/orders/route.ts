import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
  const orders = await prisma.salesOrder.findMany({ include: { customer: { select: { companyName: true, code: true } }, items: true }, orderBy: { createdAt: 'desc' }, take: 200 });
  return NextResponse.json(orders);
}
