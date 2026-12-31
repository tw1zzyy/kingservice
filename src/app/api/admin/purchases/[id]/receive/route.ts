import { NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { ensureMainWarehouse } from '@/lib/warehouse';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
  const { id } = await params;
  const b = await request.json().catch(() => ({}));
  const requested = Array.isArray(b.items) ? b.items : [];
  if (!requested.length) return NextResponse.json({ error: 'Zadejte přijaté položky.' }, { status: 400 });
  try {
    const receipt = await prisma.$transaction(async tx => {
      const order = await tx.purchaseOrder.findUnique({ where: { id }, include: { items: true } });
      if (!order || ['CANCELLED','RECEIVED'].includes(order.status)) throw new Error('Objednávka neexistuje nebo již byla uzavřena.');
      const warehouse = await ensureMainWarehouse(tx);
      const receiptNumber = `GR-${Date.now()}`;
      const receiptItems: { productId: string; quantity: Prisma.Decimal; unitPrice: Prisma.Decimal }[] = [];
      for (const raw of requested) {
        const item = order.items.find(x => x.id === String(raw.itemId));
        const quantity = new Prisma.Decimal(Number(raw.quantity));
        if (!item || quantity.lessThanOrEqualTo(0) || quantity.greaterThan(item.quantity.minus(item.receivedQuantity))) throw new Error('Přijaté množství překračuje objednané množství.');
        const stock = await tx.warehouseStock.upsert({ where: { warehouseId_productId: { warehouseId: warehouse.id, productId: item.productId } }, update: {}, create: { warehouseId: warehouse.id, productId: item.productId, onHand: 0, reserved: 0 } });
        const updated = await tx.warehouseStock.update({ where: { id: stock.id }, data: { onHand: { increment: quantity } } });
        await tx.product.update({ where: { id: item.productId }, data: { stockQuantity: updated.onHand, purchasePrice: item.unitPrice } });
        await tx.stockMovement.create({ data: { warehouseId: warehouse.id, productId: item.productId, userId: admin.id, type: 'RECEIPT', quantity, onHandAfter: updated.onHand, reservedAfter: updated.reserved, reference: receiptNumber, note: `Příjem z nákupní objednávky ${order.orderNumber}` } });
        await tx.purchaseOrderItem.update({ where: { id: item.id }, data: { receivedQuantity: { increment: quantity } } });
        receiptItems.push({ productId: item.productId, quantity, unitPrice: item.unitPrice });
      }
      const updatedItems = await tx.purchaseOrderItem.findMany({ where: { purchaseOrderId: id } });
      const complete = updatedItems.every(x => x.receivedQuantity.greaterThanOrEqualTo(x.quantity));
      await tx.purchaseOrder.update({ where: { id }, data: { status: complete ? 'RECEIVED' : 'PARTIALLY_RECEIVED' } });
      return tx.goodsReceipt.create({ data: { receiptNumber, purchaseOrderId: id, receivedById: admin.id, note: b.note ? String(b.note).slice(0,500) : null, items: { create: receiptItems } }, include: { items: true } });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'GOODS_RECEIVED', entity: 'GoodsReceipt', entityId: receipt.id, metadata: { purchaseOrderId: id, receiptNumber: receipt.receiptNumber } } });
    return NextResponse.json(receipt, { status: 201 });
  } catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : 'Příjem nelze provést.' }, { status: 400 }); }
}
