import { cookies } from 'next/headers';
import { jwtVerify, SignJWT } from 'jose';
import { prisma } from './prisma';

const secret = process.env.AUTH_SECRET;
if (!secret && process.env.NODE_ENV === 'production') throw new Error('AUTH_SECRET must be configured');
const key = new TextEncoder().encode(secret || 'development-only-change-this-secret-king-service');
const COOKIE = 'ks_session';
export async function createSession(user: { id: string; role: string; customerId: string | null }) {
  const token = await new SignJWT({ role: user.role, customerId: user.customerId })
    .setProtectedHeader({ alg: 'HS256' }).setSubject(user.id).setIssuedAt().setExpirationTime('7d').sign(key);
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 7 });
}
export async function clearSession() { (await cookies()).delete(COOKIE); }
export async function getSessionUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key);
    if (!payload.sub) return null;
    return await prisma.user.findFirst({ where: { id: payload.sub, active: true }, include: { customer: true } });
  } catch { return null; }
}
export const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
