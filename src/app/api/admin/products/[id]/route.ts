import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { requireAdmin } from '@/lib/admin';

type Ctx = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, { params }: Ctx) {
  const admin = await requireAdmin(); if (!admin) return NextResponse.json({ error: 'Nepovolený přístup.' }, { status: 403 });
  const { id } = await params;
  try {
    const b = await request.json();
    const data: Prisma.ProductUncheckedUpdateInput = {};
    const fields = data as Record<string, any>;
    for (const k of ['name','sku','ean','description','brand','manufacturer','categoryId','unit','currency','active']) if (k in b) fields[k] = b[k] === '' && ['ean','description','brand','manufacturer','categoryId'].includes(k) ? null : b[k];
    for (const k of ['purchasePrice','sellingPrice','minOrderQty','packQuantity','minStock']) if (k in b) { const n = Number(b[k]); if (!Number.isFinite(n) || n < 0 || (k === 'minOrderQty' && n === 0)) return NextResponse.json({ error: `Neplatná hodnota: ${k}` }, { status: 400 }); fields[k] = n; }
    const product = await prisma.product.update({ where: { id }, data });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'PRODUCT_UPDATED', entity: 'Product', entityId: id, metadata: { fields: Object.keys(data) } } });
    return NextResponse.json(product);
  } catch { return NextResponse.json({ error: 'Produkt nebyl nalezen nebo jsou data neplatná.' }, { status: 400 }); }
}
export async function DELETE(_: Request, { params }: Ctx) {
  const admin = await requireAdmin(); if (!admin) return NextResponse.json({ error: 'Nepovolený přístup.' }, { status: 403 });
  const { id } = await params;
  try { const p = await prisma.product.update({ where: { id }, data: { active: false } }); await prisma.auditLog.create({ data: { userId: admin.id, action: 'PRODUCT_DEACTIVATED', entity: 'Product', entityId: id } }); return NextResponse.json(p); }
  catch { return NextResponse.json({ error: 'Produkt nebyl nalezen.' }, { status: 404 }); }
}
