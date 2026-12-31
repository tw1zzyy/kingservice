import { NextResponse } from 'next/server';
import { OrderStatus, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { ensureMainWarehouse } from '@/lib/warehouse';

const allowed = new Set(Object.values(OrderStatus));
const reserving = new Set<OrderStatus>(['CONFIRMED', 'PREPARING', 'READY_FOR_DELIVERY']);
const transitions: Record<OrderStatus, OrderStatus[]> = {
  NEW: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY_FOR_DELIVERY', 'CANCELLED'],
  READY_FOR_DELIVERY: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  if (typeof body.status !== 'string' || !allowed.has(body.status as OrderStatus)) return NextResponse.json({ error: 'Neplatný stav objednávky.' }, { status: 400 });
  try {
    const updated = await prisma.$transaction(async tx => {
      const current = await tx.salesOrder.findUnique({ where: { id }, include: { items: true } });
      if (!current) throw new Error('Objednávka nebyla nalezena.');
      const next = body.status as OrderStatus;
      if (current.status === next) return current;
      if (!transitions[current.status].includes(next)) throw new Error(`Nepovolený přechod stavu: ${current.status} → ${next}.`);
      const warehouse = await ensureMainWarehouse(tx);
      const shouldReserve = reserving.has(next);
      const isCurrentlyReserved = reserving.has(current.status);
      if (shouldReserve && !isCurrentlyReserved) {
        for (const item of current.items) {
          const stock = await tx.warehouseStock.upsert({ where: { warehouseId_productId: { warehouseId: warehouse.id, productId: item.productId } }, update: {}, create: { warehouseId: warehouse.id, productId: item.productId, onHand: 0, reserved: 0 } });
          const available = stock.onHand.minus(stock.reserved);
          if (available.lessThan(item.quantity)) throw new Error(`Nedostatek zásob pro ${item.sku}. Dostupné: ${available.toString()}, požadováno: ${item.quantity.toString()}.`);
          const changed = await tx.warehouseStock.update({ where: { id: stock.id }, data: { reserved: { increment: item.quantity } } });
          await tx.stockMovement.create({ data: { warehouseId: warehouse.id, productId: item.productId, userId: admin.id, type: 'RESERVATION', quantity: item.quantity, onHandAfter: changed.onHand, reservedAfter: changed.reserved, reference: current.orderNumber, note: 'Rezervace potvrzené objednávky' } });
        }
      }
      if (next === 'OUT_FOR_DELIVERY') {
        for (const item of current.items) {
          const stock = await tx.warehouseStock.findUnique({ where: { warehouseId_productId: { warehouseId: warehouse.id, productId: item.productId } } });
          if (!stock || stock.reserved.lessThan(item.quantity) || stock.onHand.lessThan(item.quantity)) throw new Error(`Rezervace skladu pro ${item.sku} není k dispozici.`);
          const changed = await tx.warehouseStock.update({ where: { id: stock.id }, data: { onHand: { decrement: item.quantity }, reserved: { decrement: item.quantity } } });
          await tx.product.update({ where: { id: item.productId }, data: { stockQuantity: changed.onHand } });
          await tx.stockMovement.create({ data: { warehouseId: warehouse.id, productId: item.productId, userId: admin.id, type: 'SHIPMENT', quantity: item.quantity, onHandAfter: changed.onHand, reservedAfter: changed.reserved, reference: current.orderNumber, note: 'Vyskladnění objednávky k doručení' } });
        }
      } else if (next === 'CANCELLED' && isCurrentlyReserved) {
        for (const item of current.items) {
          const stock = await tx.warehouseStock.findUnique({ where: { warehouseId_productId: { warehouseId: warehouse.id, productId: item.productId } } });
          if (!stock || stock.reserved.lessThan(item.quantity)) throw new Error(`Rezervaci pro ${item.sku} nelze bezpečně uvolnit.`);
          const changed = await tx.warehouseStock.update({ where: { id: stock.id }, data: { reserved: { decrement: item.quantity } } });
          await tx.stockMovement.create({ data: { warehouseId: warehouse.id, productId: item.productId, userId: admin.id, type: 'RELEASE', quantity: item.quantity, onHandAfter: changed.onHand, reservedAfter: changed.reserved, reference: current.orderNumber, note: 'Uvolnění rezervace zrušené objednávky' } });
        }
      }
      const order = await tx.salesOrder.update({ where: { id }, data: { status: next, ...(next === 'CONFIRMED' ? { confirmedAt: new Date() } : {}) } });
      await tx.auditLog.create({ data: { userId: admin.id, action: 'ORDER_STATUS_CHANGED', entity: 'SalesOrder', entityId: id, metadata: { from: current.status, to: next } } });
      return order;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return NextResponse.json(updated);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Stav objednávky nelze změnit.' }, { status: 400 });
  }
}
