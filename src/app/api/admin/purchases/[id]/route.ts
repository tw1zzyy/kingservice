import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
  const { id } = await params;
  const b = await request.json().catch(() => ({}));
  const allowed = ['DRAFT','SENT','CONFIRMED','CANCELLED'];
  if (!allowed.includes(String(b.status))) return NextResponse.json({ error: 'Neplatný stav objednávky.' }, { status: 400 });
  const current = await prisma.purchaseOrder.findUnique({ where: { id } });
  if (!current || ['RECEIVED','PARTIALLY_RECEIVED'].includes(current.status)) return NextResponse.json({ error: 'Objednávku nelze v tomto stavu změnit.' }, { status: 409 });
  const order = await prisma.purchaseOrder.update({ where: { id }, data: { status: b.status } });
  await prisma.auditLog.create({ data: { userId: admin.id, action: 'PURCHASE_ORDER_STATUS_CHANGED', entity: 'PurchaseOrder', entityId: id, metadata: { status: b.status } } });
  return NextResponse.json(order);
}
