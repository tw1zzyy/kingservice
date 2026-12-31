import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
export async function GET() {
 const user = await getSessionUser();
 if (!user || user.role !== 'CUSTOMER' || !user.customerId) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
 const orders = await prisma.salesOrder.findMany({ where: { customerId: user.customerId }, include: { items: true }, orderBy: { createdAt: 'desc' } });
 return NextResponse.json(orders);
}
export async function POST(req: Request) {
 const user = await getSessionUser();
 if (!user || user.role !== 'CUSTOMER' || !user.customerId || !user.customer?.active) return NextResponse.json({ error: 'Pro objednávku se přihlaste jako aktivní B2B zákazník.' }, { status: 401 });
 const body = await req.json().catch(() => ({}));
 if (!Array.isArray(body.items) || body.items.length === 0) return NextResponse.json({ error: 'Košík je prázdný.' }, { status: 400 });
 try {
  const order = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
   const ids: string[] = Array.from(new Set<string>(body.items.map((x: any): string => String(x.productId))));
   const products = await tx.product.findMany({ where: { id: { in: ids }, active: true } });
   if (products.length !== ids.length) throw new Error('Některé zboží již není dostupné.');
   if (new Set(products.map(p => p.currency)).size > 1) throw new Error('V jedné objednávce nelze kombinovat různé měny. Rozdělte zboží do samostatných objednávek.');
   const now = new Date();
   const customerPrices = await tx.customerPrice.findMany({ where: { customerId: user.customerId!, productId: { in: ids }, validFrom: { lte: now }, OR: [{ validTo: null }, { validTo: { gte: now } }] }, orderBy: { validFrom: 'desc' } });
   const lines = body.items.map((item: any) => {
    const p = products.find(x => x.id === String(item.productId))!;
    const qty = new Prisma.Decimal(String(item.quantity));
    if (!qty.isFinite() || qty.lte(0) || qty.lt(p.minOrderQty)) throw new Error(`Neplatné množství: ${p.name}`);
    const candidates = customerPrices.filter(x => x.productId === p.id);
    const promo = candidates.find(x => x.type === 'PROMOTIONAL');
    const standard = candidates.find(x => x.type === 'STANDARD');
    const unitPrice = promo?.price ?? standard?.price ?? p.sellingPrice;
    const lineTotal = qty.mul(unitPrice).toDecimalPlaces(2);
    return { productId: p.id, productName: p.name, sku: p.sku, quantity: qty, unit: p.unit, unitPrice, lineTotal, vatRate: new Prisma.Decimal(0) };
   });
   const subtotal = lines.reduce((s: Prisma.Decimal, l: (typeof lines)[number]) => s.add(l.lineTotal), new Prisma.Decimal(0)).toDecimalPlaces(2);
   const orderNumber = `KS-${new Date().toISOString().slice(0,10).replaceAll('-','')}-${Math.random().toString(36).slice(2,7).toUpperCase()}`;
   return tx.salesOrder.create({ data: { orderNumber, customerId: user.customerId!, currency: products[0].currency, subtotal, vatTotal: new Prisma.Decimal(0), total: subtotal, deliveryNote: String(body.deliveryNote || '').slice(0,1000), source: 'B2B', items: { create: lines } }, include: { items: true } });
  });
  return NextResponse.json(order, { status: 201 });
 } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Objednávku se nepodařilo uložit.' }, { status: 400 }); }
}
