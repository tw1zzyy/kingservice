import Link from 'next/link';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const statusLabels: Record<string,string> = {
  NEW: 'Nová', CONFIRMED: 'Potvrzená', PREPARING: 'Připravuje se',
  READY_FOR_DELIVERY: 'Připravená', OUT_FOR_DELIVERY: 'Na cestě',
  DELIVERED: 'Doručená', CANCELLED: 'Zrušená'
};

export default async function AdminDashboard() {
  const [productCount, customerCount, pendingOrders, products, recentOrders] = await Promise.all([
    prisma.product.count({ where: { active: true } }),
    prisma.customer.count({ where: { active: true } }),
    prisma.salesOrder.count({ where: { status: 'NEW' } }),
    prisma.product.findMany({ where: { active: true }, select: { stockQuantity: true, minStock: true } }),
    prisma.salesOrder.findMany({
      take: 8, orderBy: { createdAt: 'desc' },
      include: { customer: { select: { companyName: true } } }
    })
  ]);
  const lowStock = products.filter(p => Number(p.stockQuantity) <= Number(p.minStock)).length;

  return <div className="admin-overview">
    <div className="page-heading">
      <div><div className="eyebrow">KING SERVICE / ADMINISTRACE</div><h1>Dashboard</h1><p>Aktuální přehled dat z provozní databáze.</p></div>
      <Link href="/" className="btn btn-secondary">Zobrazit veřejný web ↗</Link>
    </div>
    <section className="admin-kpi-grid">
      <article className="admin-kpi"><span>Aktivní produkty</span><strong>{productCount}</strong><small>V katalogu</small></article>
      <article className="admin-kpi"><span>Aktivní zákazníci</span><strong>{customerCount}</strong><small>Schválené B2B účty</small></article>
      <article className="admin-kpi"><span>Nové objednávky</span><strong>{pendingOrders}</strong><small>Čekají na zpracování</small></article>
      <article className="admin-kpi"><span>Nízké skladové zásoby</span><strong>{lowStock}</strong><small>Produkty na minimu</small></article>
    </section>
    <section className="admin-shortcuts">
      <Link href="/admin/customers"><b>Schválení registrací</b><span>Kontrola a aktivace zákaznických účtů →</span></Link>
      <Link href="/admin/catalog"><b>Katalog a ceny</b><span>Správa produktů, zásob a cen →</span></Link>
      <Link href="/admin/operations"><b>Objednávky a provoz</b><span>Správa objednávek a zákazníků →</span></Link>
      <Link href="/admin/procurement"><b>Nákup</b><span>Dodavatelé a nákupní objednávky →</span></Link>
      <Link href="/admin/warehouse"><b>Sklad</b><span>Zásoby a skladové pohyby →</span></Link>
    </section>
    <section className="panel admin-recent">
      <div className="panel-header"><div><h2>Poslední objednávky</h2><p>Aktuální data z databáze KING SERVICE</p></div><Link href="/admin/operations" className="more-btn">Všechny objednávky →</Link></div>
      {recentOrders.length === 0 ? <div className="empty-state">Zatím zde nejsou žádné objednávky.</div> : <div className="table-wrap"><table><thead><tr><th>ČÍSLO</th><th>ZÁKAZNÍK</th><th>DATUM</th><th>ČÁSTKA</th><th>STAV</th></tr></thead><tbody>
      {recentOrders.map(order => <tr key={order.id}><td><strong>{order.orderNumber}</strong></td><td>{order.customer.companyName}</td><td>{new Date(order.createdAt).toLocaleDateString('cs-CZ')}</td><td><strong>{new Intl.NumberFormat('cs-CZ',{style:'currency',currency:order.currency,maximumFractionDigits:0}).format(Number(order.total))}</strong></td><td><span className={`status-tag ${order.status==='NEW'?'new':order.status==='CANCELLED'?'delivery':'confirmed'}`}>{statusLabels[order.status]||order.status}</span></td></tr>)}
      </tbody></table></div>}
    </section>
  </div>;
}
