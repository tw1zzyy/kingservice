import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (typeof body.active !== 'boolean') return NextResponse.json({ error: 'Neplatný stav účtu.' }, { status: 400 });
  const exists = await prisma.customer.findUnique({ where: { id }, select: { id: true } });
  if (!exists) return NextResponse.json({ error: 'Zákazník nebyl nalezen.' }, { status: 404 });
  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.customer.update({ where: { id }, data: { active: body.active } });
    await tx.user.updateMany({ where: { customerId: id, role: 'CUSTOMER' }, data: { active: body.active } });
    await tx.auditLog.create({ data: { userId: admin.id, action: body.active ? 'CUSTOMER_ACTIVATED' : 'CUSTOMER_DEACTIVATED', entity: 'Customer', entityId: id } });
  });
  return NextResponse.json({ success: true, active: body.active });
}
