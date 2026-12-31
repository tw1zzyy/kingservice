import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';
import { ensureMainWarehouse } from '@/lib/warehouse';

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
  const warehouse = await ensureMainWarehouse();
  const [stocks, movements] = await Promise.all([
    prisma.warehouseStock.findMany({ where: { warehouseId: warehouse.id }, include: { product: { select: { id: true, sku: true, name: true, unit: true, minStock: true, currency: true } } }, orderBy: { product: { name: 'asc' } } }),
    prisma.stockMovement.findMany({ where: { warehouseId: warehouse.id }, include: { product: { select: { sku: true, name: true, unit: true } }, user: { select: { fullName: true } } }, orderBy: { createdAt: 'desc' }, take: 100 }),
  ]);
  return NextResponse.json({ warehouse, stocks, movements });
}
