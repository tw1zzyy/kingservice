import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
  const suppliers = await prisma.supplier.findMany({ orderBy: { companyName: 'asc' }, include: { _count: { select: { purchaseOrders: true } } } });
  return NextResponse.json(suppliers);
}

export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
  const b = await request.json().catch(() => ({}));
  const companyName = String(b.companyName ?? '').trim();
  const code = String(b.code ?? '').trim().toUpperCase();
  if (!companyName || !code) return NextResponse.json({ error: 'Název společnosti a kód jsou povinné.' }, { status: 400 });
  try {
    const supplier = await prisma.supplier.create({ data: {
      companyName: companyName.slice(0, 180), code: code.slice(0, 40), ico: b.ico ? String(b.ico).slice(0, 30) : null,
      dic: b.dic ? String(b.dic).slice(0, 30) : null, email: b.email ? String(b.email).slice(0, 180) : null,
      phone: b.phone ? String(b.phone).slice(0, 50) : null, contactPerson: b.contactPerson ? String(b.contactPerson).slice(0, 120) : null,
      street: b.street ? String(b.street).slice(0, 180) : null, city: b.city ? String(b.city).slice(0, 100) : null,
      postalCode: b.postalCode ? String(b.postalCode).slice(0, 20) : null, country: String(b.country || 'CZ').slice(0, 2).toUpperCase(),
      currency: b.currency === 'EUR' ? 'EUR' : 'CZK', paymentTerms: Math.max(0, Math.min(365, Number(b.paymentTerms) || 14)),
      leadTimeDays: Math.max(0, Math.min(365, Number(b.leadTimeDays) || 3)), notes: b.notes ? String(b.notes).slice(0, 2000) : null,
    } });
    await prisma.auditLog.create({ data: { userId: admin.id, action: 'SUPPLIER_CREATED', entity: 'Supplier', entityId: supplier.id } });
    return NextResponse.json(supplier, { status: 201 });
  } catch { return NextResponse.json({ error: 'Dodavatele nelze uložit. Zkontrolujte unikátní kód.' }, { status: 400 }); }
}

export async function PATCH(request: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Přístup odepřen.' }, { status: 403 });
  const b = await request.json().catch(() => ({}));
  if (!b.id) return NextResponse.json({ error: 'Chybí ID dodavatele.' }, { status: 400 });
  const supplier = await prisma.supplier.update({ where: { id: String(b.id) }, data: { active: Boolean(b.active) } }).catch(() => null);
  if (!supplier) return NextResponse.json({ error: 'Dodavatel nebyl nalezen.' }, { status: 404 });
  await prisma.auditLog.create({ data: { userId: admin.id, action: supplier.active ? 'SUPPLIER_ACTIVATED' : 'SUPPLIER_DEACTIVATED', entity: 'Supplier', entityId: supplier.id } });
  return NextResponse.json(supplier);
}
