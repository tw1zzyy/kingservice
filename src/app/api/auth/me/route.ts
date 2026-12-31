import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
export async function GET() {
 const user = await getSessionUser();
 if (!user) return NextResponse.json({ error: 'Nepřihlášený uživatel.' }, { status: 401 });
 return NextResponse.json({ id: user.id, fullName: user.fullName, email: user.email, role: user.role, customer: user.customer ? { id: user.customer.id, companyName: user.customer.companyName, code: user.customer.code, defaultCurrency: user.customer.defaultCurrency } : null });
}
