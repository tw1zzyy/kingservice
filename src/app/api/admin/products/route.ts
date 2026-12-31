import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { ensureMainWarehouse } from '@/lib/warehouse';

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Nepovolený přístup.' }, { status: 403 });
  const products = await prisma.product.findMany({ include: { category: true }, orderBy: [{ active: 'desc' }, { name: 'asc' }] });
  return NextResponse.json(products);
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Nepovolený přístup.' }, { status: 403 });
  try {
    const b = await request.json();
    const name = String(b.name ?? '').trim(); const sku = String(b.sku ?? '').trim();
    const purchasePrice = Number(b.purchasePrice); const sellingPrice = Number(b.sellingPrice);
    const minOrderQty = Number(b.minOrderQty ?? 1); const stockQuantity = Number(b.stockQuantity ?? 0);
    if (!name || !sku || !Number.isFinite(purchasePrice) || purchasePrice < 0 || !Number.isFinite(sellingPrice) || sellingPrice < 0 || !Number.isFinite(minOrderQty) || minOrderQty <= 0 || !Number.isFinite(stockQuantity) || stockQuantity < 0) return NextResponse.json({ error: 'Zkontrolujte název, SKU, ceny, sklad a minimální množství.' }, { status: 400 });
    const currency = b.currency === 'EUR' ? 'EUR' : 'CZK';
    const product = await prisma.$transaction(async tx => {
      const created = await tx.product.create({ data: { name, sku, ean: b.ean ? String(b.ean).trim() : null, description: b.description ? String(b.description) : null, brand: b.brand ? String(b.brand) : null, manufacturer: b.manufacturer ? String(b.manufacturer) : null, categoryId: b.categoryId || null, unit: String(b.unit || 'ks'), purchasePrice, sellingPrice, minOrderQty, packQuantity: Number(b.packQuantity || 1), stockQuantity, minStock: Number(b.minStock || 0), currency, active: b.active !== false } });
      const warehouse = await ensureMainWarehouse(tx);
      const stock = await tx.warehouseStock.create({ data: { warehouseId: warehouse.id, productId: created.id, onHand: stockQuantity, reserved: 0 } });
      if (stockQuantity > 0) await tx.stockMovement.create({ data: { warehouseId: warehouse.id, productId: created.id, userId: admin.id, type: 'RECEIPT', quantity: stockQuantity, onHandAfter: stock.onHand, reservedAfter: 0, note: 'Počáteční stav při založení produktu' } });
      await tx.auditLog.create({ data: { userId: admin.id, action: 'PRODUCT_CREATED', entity: 'Product', entityId: created.id, metadata: { sku, name, openingStock: stockQuantity } } });
      return created;
    });
    return NextResponse.json(product, { status: 201 });
  } catch (e) { return NextResponse.json({ error: e instanceof Error && e.message.includes('Unique') ? 'SKU již existuje.' : 'Produkt se nepodařilo vytvořit.' }, { status: 400 }); }
}
