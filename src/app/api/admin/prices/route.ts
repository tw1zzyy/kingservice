import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

export async function GET(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Nepovolený přístup.' }, { status: 403 });
  const { searchParams } = new URL(request.url); const customerId = searchParams.get('customerId');
  if (!customerId) return NextResponse.json({ error: 'Chybí customerId.' }, { status: 400 });
  const rows = await prisma.customerPrice.findMany({ where: { customerId }, include: { product: { select: { id: true, sku: true, name: true, currency: true, sellingPrice: true, active: true } } }, orderBy: [{ product: { name: 'asc' } }, { type: 'asc' }, { validFrom: 'desc' }] });
  return NextResponse.json(rows);
}
export async function POST(request: Request) {
  const admin = await requireAdmin(); if (!admin) return NextResponse.json({ error: 'Nepovolený přístup.' }, { status: 403 });
  try {
    const b = await request.json(); const customerId = String(b.customerId || ''); const productId = String(b.productId || ''); const type = b.type === 'PROMOTIONAL' ? 'PROMOTIONAL' : 'STANDARD'; const price = Number(b.price);
    const validFrom = b.validFrom ? new Date(b.validFrom) : new Date(); const validTo = b.validTo ? new Date(b.validTo) : null;
    if (!customerId || !productId || !Number.isFinite(price) || price < 0 || Number.isNaN(validFrom.getTime()) || (validTo && (Number.isNaN(validTo.getTime()) || validTo <= validFrom))) return NextResponse.json({ error: 'Zkontrolujte zákazníka, produkt, cenu a období platnosti.' }, { status: 400 });
    const [customer, product] = await Promise.all([prisma.customer.findUnique({ where: { id: customerId } }), prisma.product.findUnique({ where: { id: productId } })]);
    if (!customer || !product) return NextResponse.json({ error: 'Zákazník nebo produkt nebyl nalezen.' }, { status: 404 });
    const created = await prisma.$transaction(async tx => {
      await tx.customerPrice.updateMany({ where: { customerId, productId, type, validTo: null, validFrom: { lt: validFrom } }, data: { validTo: validFrom } });
      return tx.customerPrice.create({ data: { customerId, productId, type, price, validFrom, validTo } });
    });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'CUSTOMER_PRICE_SET', entity: 'CustomerPrice', entityId: created.id, metadata: { customerId, productId, type, price, validFrom, validTo } } });
    return NextResponse.json(created, { status: 201 });
  } catch { return NextResponse.json({ error: 'Cenu se nepodařilo uložit. Ověřte data.' }, { status: 400 }); }
}
