import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { ensureMainWarehouse } from '@/lib/warehouse';

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const productId = String(body.productId ?? '');
  const type = String(body.type ?? '');
  const quantity = Number(body.quantity);
  const note = body.note ? String(body.note).slice(0, 500) : null;
  if (!productId || !['RECEIPT', 'ISSUE', 'ADJUSTMENT'].includes(type) || !Number.isFinite(quantity) || quantity <= 0 || quantity > 1_000_000) {
    return NextResponse.json({ error: 'Zadejte produkt, typ operace a kladné množství.' }, { status: 400 });
  }
  try {
    const result = await prisma.$transaction(async tx => {
      const warehouse = await ensureMainWarehouse(tx);
      const product = await tx.product.findUnique({ where: { id: productId } });
      if (!product || !product.active) throw new Error('Produkt nebyl nalezen nebo není aktivní.');
      const stock = await tx.warehouseStock.upsert({ where: { warehouseId_productId: { warehouseId: warehouse.id, productId } }, update: {}, create: { warehouseId: warehouse.id, productId, onHand: 0, reserved: 0 } });
      const q = new Prisma.Decimal(quantity);
      let onHand = stock.onHand;
      if (type === 'RECEIPT') onHand = onHand.plus(q);
      if (type === 'ISSUE') {
        if (stock.onHand.minus(stock.reserved).lessThan(q)) throw new Error('Nedostatečný dostupný skladový zůstatek.');
        onHand = onHand.minus(q);
      }
      if (type === 'ADJUSTMENT') {
        if (q.lessThan(stock.reserved)) throw new Error('Fyzický stav nemůže být nižší než již rezervované množství.');
        onHand = q;
      }
      const updated = await tx.warehouseStock.update({ where: { id: stock.id }, data: { onHand } });
      await tx.product.update({ where: { id: productId }, data: { stockQuantity: onHand } });
      const movement = await tx.stockMovement.create({ data: { warehouseId: warehouse.id, productId, userId: admin.id, type: type as 'RECEIPT'|'ISSUE'|'ADJUSTMENT', quantity: type === 'ADJUSTMENT' ? q.minus(stock.onHand) : q, onHandAfter: updated.onHand, reservedAfter: updated.reserved, note } });
      await tx.auditLog.create({ data: { userId: admin.id, action: `STOCK_${type}`, entity: 'WarehouseStock', entityId: updated.id, metadata: { productId, quantity, onHandAfter: onHand.toString(), note } } });
      return { stock: updated, movement };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Skladovou operaci nelze provést.' }, { status: 400 });
  }
}
