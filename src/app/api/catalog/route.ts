import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
export async function GET() {
 const user = await getSessionUser();
 const products = await prisma.product.findMany({ where: { active: true }, include: { category: true }, orderBy: { name: 'asc' } });
 const now = new Date();
 const customerId = user?.role === 'CUSTOMER' ? user.customerId : null;
 const prices = customerId ? await prisma.customerPrice.findMany({ where: { customerId, validFrom: { lte: now }, OR: [{ validTo: null }, { validTo: { gte: now } }] }, orderBy: [{ type: 'asc' }, { validFrom: 'desc' }] }) : [];
 const priceMap = new Map<string, number>();
 for (const p of prices) if (!priceMap.has(p.productId) || p.type === 'PROMOTIONAL') priceMap.set(p.productId, Number(p.price));
 return NextResponse.json(products.map(p => ({ id: p.id, sku: p.sku, name: p.name, description: p.description, category: p.category?.name ?? 'Ostatní', unit: p.unit, minOrderQty: Number(p.minOrderQty), available: Number(p.stockQuantity), price: customerId ? (priceMap.get(p.id) ?? Number(p.sellingPrice)) : null, currency: p.currency, requiresLogin: !customerId })));
}
