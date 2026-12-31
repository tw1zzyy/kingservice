import { NextResponse } from 'next/server';
import { compare } from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { createSession } from '@/lib/auth';
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const email = String(body.email || '').trim().toLowerCase();
  const password = String(body.password || '');
  const user = await prisma.user.findUnique({ where: { email }, include: { customer: true } });
  if (!user || !user.active || (user.role === 'CUSTOMER' && !user.customer?.active) || !(await compare(password, user.passwordHash))) return NextResponse.json({ error: 'Neplatný e-mail nebo heslo, případně účet čeká na aktivaci.' }, { status: 401 });
  await createSession(user);
  return NextResponse.json({ id: user.id, fullName: user.fullName, role: user.role, company: user.customer?.companyName ?? null });
}
