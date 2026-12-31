import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
  const [orders, suppliers, products] = await Promise.all([
    prisma.purchaseOrder.findMany({ orderBy: { createdAt: 'desc' }, include: { supplier: true, items: true, receipts: { include: { items: true } } } }),
    prisma.supplier.findMany({ where: { active: true }, orderBy: { companyName: 'asc' } }),
    prisma.product.findMany({ where: { active: true }, orderBy: { name: 'asc' }, select: { id: true, name: true, sku: true, unit: true, purchasePrice: true, currency: true } }),
  ]);
  return NextResponse.json({ orders, suppliers, products });
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
  const b = await request.json().catch(() => ({}));
  const supplierId = String(b.supplierId ?? '');
  const rawItems = Array.isArray(b.items) ? b.items : [];
  if (!supplierId || !rawItems.length) return NextResponse.json({ error: 'Vyberte dodavatele a alespoň jednu položku.' }, { status: 400 });
  try {
    const result = await prisma.$transaction(async tx => {
      const supplier = await tx.supplier.findFirst({ where: { id: supplierId, active: true } });
      if (!supplier) throw new Error('Dodavatel nebyl nalezen nebo není aktivní.');


      const clean: { productId: string; quantity: number; unitPrice: number }[] =
  rawItems.map((x: any) => ({
    productId: String(x.productId),
    quantity: Number(x.quantity),
    unitPrice: Number(x.unitPrice),
  }));

if (
  clean.some(
    (x) =>
      !x.productId ||
      !Number.isFinite(x.quantity) ||
      x.quantity <= 0 ||
      !Number.isFinite(x.unitPrice) ||
      x.unitPrice < 0
  )
) {
  throw new Error('Zkontrolujte množství a nákupní ceny.');
}

const ids: string[] = [...new Set(clean.map((x) => x.productId))];


      const products = await tx.product.findMany({ where: { id: { in: ids }, active: true } });
      if (products.length !== ids.length) throw new Error('Některý produkt nebyl nalezen.');
      if (products.some(p => p.currency !== supplier.currency)) throw new Error('Měna dodavatele a produktů se musí shodovat.');
      const lines = clean.map(x => { const p = products.find(y => y.id === x.productId)!; const qty = new Prisma.Decimal(x.quantity); const price = new Prisma.Decimal(x.unitPrice); return { productId: p.id, productName: p.name, sku: p.sku, quantity: qty, unit: p.unit, unitPrice: price, lineTotal: qty.mul(price).toDecimalPlaces(2) }; });
      const subtotal = lines.reduce((sum: Prisma.Decimal, line) => sum.add(line.lineTotal), new Prisma.Decimal(0)).toDecimalPlaces(2);
      const count = await tx.purchaseOrder.count();
      const orderNumber = `PO-${new Date().toISOString().slice(0,10).replaceAll('-','')}-${String(count + 1).padStart(4,'0')}`;
      return tx.purchaseOrder.create({ data: { orderNumber, supplierId, createdById: admin.id, currency: supplier.currency, subtotal,
        expectedAt: b.expectedAt ? new Date(String(b.expectedAt)) : null, note: b.note ? String(b.note).slice(0,1000) : null,
        items: { create: lines } }, include: { supplier: true, items: true } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'PURCHASE_ORDER_CREATED', entity: 'PurchaseOrder', entityId: result.id, metadata: { orderNumber: result.orderNumber } } });
    return NextResponse.json(result, { status: 201 });
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Nákupní objednávku nelze vytvořit.' }, { status: 400 }); }
}
