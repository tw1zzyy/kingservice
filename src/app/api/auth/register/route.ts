import { NextResponse } from 'next/server';
import { hash } from 'bcryptjs';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const companyName = String(body.companyName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const fullName = String(body.fullName || '').trim();
    const password = String(body.password || '');
    if (!companyName || !email || !fullName || password.length < 10) return NextResponse.json({ error: 'Vyplňte všechna pole. Heslo musí mít alespoň 10 znaků.' }, { status: 400 });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: 'Zadejte platný e-mail.' }, { status: 400 });
    if (await prisma.user.findUnique({ where: { email } })) return NextResponse.json({ error: 'Tento e-mail již existuje.' }, { status: 409 });
    const passwordHash = await hash(password, 12);
    const customer = await prisma.customer.create({ data: { code: `WEB-${Date.now().toString().slice(-8)}`, companyName, email, active: false, users: { create: { email, fullName, passwordHash, active: false, role: 'CUSTOMER' } } } });
    return NextResponse.json({ message: 'Registrace byla přijata. Po ověření údajů vám aktivujeme účet.', customerId: customer.id }, { status: 201 });
  } catch { return NextResponse.json({ error: 'Registraci se nepodařilo dokončit.' }, { status: 500 }); }
}
