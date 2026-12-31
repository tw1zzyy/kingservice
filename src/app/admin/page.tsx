'use client';

import { useMemo, useState } from 'react';
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, Boxes, Building2, CalendarDays,
  ChartNoAxesCombined, ChevronDown, ChevronLeft, ChevronRight, CircleHelp,
  ClipboardList, CreditCard, Download, Ellipsis, Euro, FileSpreadsheet, Filter,
  LayoutDashboard, LogOut, Menu, Package, Plus, Search, Settings, ShoppingCart,
  Truck, Users, Wallet, Warehouse, X, Check, Clock3, CircleAlert, SlidersHorizontal,
} from 'lucide-react';

type Product = { id: string; name: string; sku: string; category: string; stock: number; price: number; cost: number; unit: string };
type Customer = { id: string; name: string; city: string; tier: string };
type Order = { id: string; customer: string; date: string; amount: number; status: string; channel: string };

const initialProducts: Product[] = [
  { id: 'P-1001', name: 'Dürüm KING 30 cm', sku: 'DRM-KNG-30', category: 'Food Ingredients', stock: 184, price: 125, cost: 88, unit: 'bal.' },
  { id: 'P-1002', name: 'Jogurt bílý 10 kg', sku: 'DAI-YOG-10', category: 'Food Ingredients', stock: 42, price: 385, cost: 312, unit: 'ks' },
  { id: 'P-1003', name: 'Majonéza gastro 5 l', sku: 'SAU-MAY-05', category: 'Food Ingredients', stock: 9, price: 530, cost: 418, unit: 'ks' },
  { id: 'P-1004', name: 'Pizza box 32 × 32 cm', sku: 'PKG-PIZ-32', category: 'Packaging', stock: 320, price: 4.8, cost: 2.9, unit: 'ks' },
  { id: 'P-1005', name: 'Ayran 250 ml', sku: 'BEV-AYR-25', category: 'Beverages', stock: 96, price: 14, cost: 9.2, unit: 'ks' },
];
const customers: Customer[] = [
  { id: 'C-001', name: 'THE BOSS KEBAB DĚČÍN', city: 'Děčín', tier: 'Premium' },
  { id: 'C-002', name: 'PIZZERIA ROMA', city: 'Ústí nad Labem', tier: 'Standard' },
  { id: 'C-003', name: 'KEBAB HOUSE', city: 'Teplice', tier: 'Premium' },
  { id: 'C-004', name: 'BISTRO CENTRAL', city: 'Litoměřice', tier: 'Standard' },
];
const initialOrders: Order[] = [
  { id: 'KS-2026-0148', customer: 'THE BOSS KEBAB DĚČÍN', date: '29. 12. 2026', amount: 12500, status: 'Nová', channel: 'B2B portál' },
  { id: 'KS-2026-0147', customer: 'PIZZERIA ROMA', date: '29. 12. 2026', amount: 8640, status: 'Potvrzená', channel: 'Telefon' },
  { id: 'KS-2026-0146', customer: 'KEBAB HOUSE', date: '28. 12. 2026', amount: 15320, status: 'Připravuje se', channel: 'WhatsApp' },
  { id: 'KS-2026-0145', customer: 'BISTRO CENTRAL', date: '28. 12. 2026', amount: 4280, status: 'K doručení', channel: 'E-mail' },
];
const money = (n: number) => new Intl.NumberFormat('cs-CZ', { style: 'currency', currency: 'CZK', maximumFractionDigits: 0 }).format(n);

const navGroups = [
  { title: 'PŘEHLED', items: [{ label: 'Dashboard', icon: LayoutDashboard }, { label: 'Objednávky', icon: ShoppingCart, count: '8' }] },
  { title: 'OBCHOD', items: [{ label: 'Zákazníci', icon: Users }, { label: 'Produkty', icon: Package }, { label: 'Ceníky zákazníků', icon: FileSpreadsheet }] },
  { title: 'PROVOZ', items: [{ label: 'Sklad', icon: Warehouse }, { label: 'Dodavatelé', icon: Building2 }, { label: 'Nákup', icon: Boxes }, { label: 'Doprava', icon: Truck }] },
  { title: 'FINANCE', items: [{ label: 'Faktury a platby', icon: CreditCard }, { label: 'Analytika', icon: ChartNoAxesCombined }] },
];

export default function Home() {
  const [active, setActive] = useState('Dashboard');
  const [mobileNav, setMobileNav] = useState(false);
  const [search, setSearch] = useState('');
  const [products, setProducts] = useState(initialProducts);
  const [orders, setOrders] = useState(initialOrders);
  const [showOrder, setShowOrder] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(customers[0].id);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [toast, setToast] = useState('');
  const [period, setPeriod] = useState('Posledních 30 dní');
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProductName, setNewProductName] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');

  const filteredProducts = useMemo(() => products.filter(p => `${p.name} ${p.sku} ${p.category}`.toLowerCase().includes(search.toLowerCase())), [products, search]);
  const orderTotal = useMemo(() => products.reduce((sum, p) => sum + (quantities[p.id] || 0) * customerPrice(p, selectedCustomer), 0), [products, quantities, selectedCustomer]);
  function customerPrice(p: Product, customerId: string) {
    const special: Record<string, number> = { 'P-1001': customerId === 'C-001' ? 125 : customerId === 'C-002' ? 135 : 129, 'P-1002': customerId === 'C-001' ? 385 : 410 };
    return special[p.id] ?? p.price;
  }
  function notify(message: string) { setToast(message); window.setTimeout(() => setToast(''), 2800); }
  function createOrder() {
    const lines = products.filter(p => (quantities[p.id] || 0) > 0);
    if (!lines.length) { notify('Nejprve přidejte produkty do objednávky.'); return; }
    const customer = customers.find(c => c.id === selectedCustomer)!;
    const next = `KS-2026-${String(149 + orders.length - initialOrders.length).padStart(4, '0')}`;
    setOrders([{ id: next, customer: customer.name, date: '29. 12. 2026', amount: orderTotal, status: 'Nová', channel: 'Administrace' }, ...orders]);
    setQuantities({}); setShowOrder(false); setActive('Objednávky'); notify(`Objednávka ${next} byla vytvořena.`);
  }
  function addProduct() {
    if (!newProductName.trim() || !newProductPrice || Number(newProductPrice) <= 0) return;
    setProducts([...products, { id: `P-${1001 + products.length}`, name: newProductName, sku: `NEW-${100 + products.length}`, category: 'Food Ingredients', stock: 0, price: Number(newProductPrice), cost: 0, unit: 'ks' }]);
    setNewProductName(''); setNewProductPrice(''); setShowAddProduct(false); notify('Produkt byl přidán do katalogu.');
  }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark">K<span>.</span></div><div><div className="brand-name">KING SERVICE</div><div className="brand-sub">WHOLESALE PLATFORM</div></div><button className="mobile-close icon-btn" onClick={() => setMobileNav(false)}><X size={18}/></button></div>
      <div className="workspace"><div className="workspace-avatar">KS</div><div className="workspace-copy"><strong>King Service s.r.o.</strong><span>Administrace</span></div><ChevronDown size={15} className="muted-icon"/></div>
      <nav className="nav-list">{navGroups.map(group => <div className="nav-group" key={group.title}><div className="nav-heading">{group.title}</div>{group.items.map(item => <button key={item.label} onClick={() => {setActive(item.label);setMobileNav(false);}} className={`nav-item ${active === item.label ? 'active' : ''}`}><item.icon size={17}/><span>{item.label}</span>{'count' in item && <b className="nav-count">{item.count}</b>}</button>)}</div>)}</nav>
      <div className="sidebar-bottom"><button className={`nav-item ${active === 'Nastavení' ? 'active' : ''}`} onClick={() => setActive('Nastavení')}><Settings size={17}/><span>Nastavení</span></button><div className="help-card"><div className="help-icon"><CircleHelp size={17}/></div><strong>Potřebujete pomoc?</strong><p>Náš tým je vám k dispozici.</p><a href="mailto:kingservice@email.cz">Kontaktovat podporu ↗</a></div><div className="user-profile"><div className="user-avatar">MK</div><div className="user-copy"><strong>Martin K.</strong><span>Administrátor</span></div><button className="icon-btn"><Ellipsis size={18}/></button></div></div>
    </aside>
    {mobileNav && <button className="scrim" onClick={() => setMobileNav(false)} aria-label="Zavřít navigaci"/>}
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="mobile-menu icon-btn" onClick={() => setMobileNav(true)}><Menu size={20}/></button><div className="breadcrumb">King Service <span>/</span> <strong>{active}</strong></div></div><div className="topbar-right"><a href="/admin/catalog" className="btn btn-secondary">Katalog a ceny</a><a href="/admin/warehouse" className="btn btn-secondary">Sklad</a><a href="/admin/procurement" className="btn btn-secondary">Nákup a dodavatelé</a><a href="/admin/operations" className="btn btn-secondary">Provozní správa</a><div className="status-pill"><span/> Systém v provozu</div><button className="icon-btn notification-btn" onClick={() => notify('Nemáte žádná nová oznámení.')}><Bell size={18}/><i/></button><div className="top-divider"/><div className="top-user"><div className="user-avatar small">MK</div><ChevronDown size={14}/></div></div></header>
      <div className="page-content">
        {active === 'Dashboard' && <>
          <div className="page-heading"><div><div className="eyebrow">ÚTERÝ, 29. PROSINCE 2026</div><h1>Dobrý den, Martine <span>✦</span></h1><p>Tady je přehled vašeho podnikání za vybrané období.</p></div><div className="heading-actions"><button className="btn btn-secondary" onClick={() => notify('Přehled je připraven k exportu.') }><Download size={16}/> Exportovat</button><button className="btn btn-primary" onClick={() => setShowOrder(true)}><Plus size={17}/> Nová objednávka</button></div></div>
          <div className="overview-toolbar"><div className="live-label"><span className="live-dot"/> AKTUÁLNÍ PŘEHLED</div><button className="select-button" onClick={() => setPeriod(period === 'Posledních 30 dní' ? 'Tento měsíc' : period === 'Tento měsíc' ? 'Tento týden' : 'Posledních 30 dní')}><CalendarDays size={15}/>{period}<ChevronDown size={14}/></button></div>
          <section className="stats-grid">
            <Stat icon={<Wallet size={18}/>} label="Celkové tržby" value="482 650 Kč" change="12,8 %" note="oproti minulému období" up/>
            <Stat icon={<ClipboardList size={18}/>} label="Nové objednávky" value="38" change="8,2 %" note="oproti minulému období" up/>
            <Stat icon={<ChartNoAxesCombined size={18}/>} label="Hrubý zisk" value="96 530 Kč" change="4,6 %" note="oproti minulému období" up/>
            <Stat icon={<Clock3 size={18}/>} label="Čeká na vyřízení" value="8" change="2 nové" note="vyžaduje vaši pozornost" warn/>
          </section>
          <section className="content-grid main-grid"><div className="panel revenue-panel"><div className="panel-header"><div><h2>Vývoj tržeb</h2><p>Přehled obratu v čase</p></div><button className="more-btn" onClick={() => setActive('Analytika')}>Detailní přehled <ChevronRight size={15}/></button></div><div className="chart-legend"><span><i className="legend-current"/> Toto období</span><span><i className="legend-previous"/> Minulé období</span></div><RevenueChart/></div><div className="panel attention-panel"><div className="panel-header"><div><h2>Vyžaduje pozornost</h2><p>Úkoly, které čekají na vyřízení</p></div><span className="attention-count">4</span></div><div className="attention-list"><Attention icon={<ShoppingCart size={17}/>} title="Nové objednávky" desc="8 objednávek čeká na potvrzení" count="8" tone="green" onClick={() => setActive('Objednávky')}/><Attention icon={<Package size={17}/>} title="Nízké skladové zásoby" desc="3 produkty pod minimálním limitem" count="3" tone="orange" onClick={() => setActive('Sklad')}/><Attention icon={<CreditCard size={17}/>} title="Neuhrazené faktury" desc="2 faktury po splatnosti" count="2" tone="red" onClick={() => setActive('Faktury a platby')}/><Attention icon={<Truck size={17}/>} title="Dnešní rozvozy" desc="5 zastávek čeká na přiřazení" count="5" tone="blue" onClick={() => setActive('Doprava')}/></div><button className="text-link" onClick={() => notify('Zobrazeny všechny úkoly.')}>Zobrazit všechny úkoly <ArrowUpRight size={14}/></button></div></section>
          <section className="content-grid lower-grid"><div className="panel orders-panel"><div className="panel-header"><div><h2>Poslední objednávky</h2><p>Nejnovější aktivita vašich zákazníků</p></div><button className="more-btn" onClick={() => setActive('Objednávky')}>Všechny objednávky <ChevronRight size={15}/></button></div><OrdersTable orders={orders.slice(0,4)} onSelect={() => setActive('Objednávky')}/></div><div className="panel best-panel"><div className="panel-header"><div><h2>Nejprodávanější produkty</h2><p>Podle objemu prodeje</p></div><button className="icon-btn"><Ellipsis size={18}/></button></div><div className="best-list"><BestProduct n="01" name="Dürüm KING 30 cm" category="Potraviny" qty="428 bal." share={86}/><BestProduct n="02" name="Jogurt bílý 10 kg" category="Mléčné výrobky" qty="186 ks" share={58}/><BestProduct n="03" name="Pizza box 32 × 32 cm" category="Obaly" qty="1520 ks" share={42}/></div></div></section>
          <div className="dashboard-footer"><span>© 2026 KING SERVICE. Všechna práva vyhrazena.</span><span>Verze 0.1.0 <i/> Data ukázková</span></div>
        </>}
        {active === 'Produkty' && <><div className="page-heading"><div><div className="eyebrow">OBCHOD / KATALOG</div><h1>Produkty</h1><p>Spravujte sortiment, skladové zásoby a prodejní ceny.</p></div><button className="btn btn-primary" onClick={() => setShowAddProduct(true)}><Plus size={17}/> Přidat produkt</button></div><div className="panel table-panel"><div className="table-toolbar"><div className="search-box"><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Hledat produkt nebo SKU..."/></div><button className="btn btn-secondary" onClick={() => notify('Export produktů je připraven.') }><Download size={15}/> Export Excel</button><button className="btn btn-secondary" onClick={() => notify('Filtry produktů.') }><Filter size={15}/> Filtry</button></div><div className="table-wrap"><table><thead><tr><th>PRODUKT</th><th>SKU</th><th>KATEGORIE</th><th>SKLAD</th><th>NÁKUPNÍ CENA</th><th>PRODEJNÍ CENA</th><th/></tr></thead><tbody>{filteredProducts.map(p => <tr key={p.id}><td><div className="product-cell"><div className="product-thumb"><Package size={17}/></div><strong>{p.name}</strong></div></td><td className="code-cell">{p.sku}</td><td>{p.category}</td><td><span className={`stock ${p.stock < 15 ? 'stock-low' : ''}`}>{p.stock} {p.unit}</span></td><td>{money(p.cost)}</td><td><strong>{money(p.price)}</strong></td><td><button className="icon-btn" onClick={() => notify(`Detail produktu ${p.sku}`)}><Ellipsis size={18}/></button></td></tr>)}</tbody></table>{filteredProducts.length === 0 && <div className="empty-state">Žádné produkty nebyly nalezeny.</div>}</div><div className="table-foot">Zobrazeno {filteredProducts.length} z {products.length} produktů <span>Stránka 1 z 1</span></div></div></>}
        {active === 'Objednávky' && <><div className="page-heading"><div><div className="eyebrow">OBCHOD / PRODEJ</div><h1>Objednávky</h1><p>Přehled a správa zákaznických objednávek.</p></div><button className="btn btn-primary" onClick={() => setShowOrder(true)}><Plus size={17}/> Nová objednávka</button></div><div className="panel table-panel"><div className="table-toolbar"><div className="search-box"><Search size={16}/><input placeholder="Hledat číslo nebo zákazníka..." onChange={e => setSearch(e.target.value)}/></div><button className="btn btn-secondary" onClick={() => notify('Filtry objednávek.') }><SlidersHorizontal size={15}/> Filtry</button></div><OrdersTable orders={orders.filter(o => `${o.id} ${o.customer}`.toLowerCase().includes(search.toLowerCase()))} onSelect={() => notify('Detail objednávky bude dostupný v další iteraci.')}/></div></>}
        {active !== 'Dashboard' && active !== 'Produkty' && active !== 'Objednávky' && <ModulePlaceholder active={active} onBack={() => setActive('Dashboard')} />}
      </div>
    </main>
    {showOrder && <div className="modal-backdrop" onMouseDown={e => {if(e.target===e.currentTarget)setShowOrder(false)}}><div className="modal order-modal"><div className="modal-head"><div><div className="eyebrow">PRODEJ / NOVÝ ZÁZNAM</div><h2>Vytvořit objednávku</h2><p>Ceny se automaticky načtou podle zákazníka.</p></div><button className="icon-btn" onClick={() => setShowOrder(false)}><X size={19}/></button></div><div className="form-field"><label>ZÁKAZNÍK</label><select value={selectedCustomer} onChange={e => setSelectedCustomer(e.target.value)}>{customers.map(c => <option value={c.id} key={c.id}>{c.name} — {c.city}</option>)}</select><small>Individuální ceník zákazníka bude použit automaticky.</small></div><div className="order-product-head"><span>PRODUKT</span><span>CENA / MJ</span><span>MNOŽSTVÍ</span><span>CELKEM</span></div><div className="order-lines">{products.map(p => <div className="order-line" key={p.id}><div><strong>{p.name}</strong><small>{p.sku}</small></div><span>{money(customerPrice(p, selectedCustomer))}</span><input aria-label={`Množství ${p.name}`} type="number" min="0" value={quantities[p.id] || ''} placeholder="0" onChange={e => setQuantities({...quantities, [p.id]: Math.max(0, Number(e.target.value))})}/><strong>{money((quantities[p.id] || 0) * customerPrice(p, selectedCustomer))}</strong></div>)}</div><div className="order-total"><span>Celkem bez DPH</span><strong>{money(orderTotal)}</strong></div><div className="modal-actions"><button className="btn btn-secondary" onClick={() => setShowOrder(false)}>Zrušit</button><button className="btn btn-primary" onClick={createOrder}><Check size={16}/> Vytvořit objednávku</button></div></div></div>}
    {showAddProduct && <div className="modal-backdrop" onMouseDown={e => {if(e.target===e.currentTarget)setShowAddProduct(false)}}><div className="modal small-modal"><div className="modal-head"><div><div className="eyebrow">KATALOG / NOVÁ POLOŽKA</div><h2>Přidat produkt</h2></div><button className="icon-btn" onClick={() => setShowAddProduct(false)}><X size={19}/></button></div><div className="form-field"><label>NÁZEV PRODUKTU</label><input value={newProductName} onChange={e => setNewProductName(e.target.value)} placeholder="Např. Rajčatová omáčka 5 kg"/></div><div className="form-field"><label>PRODEJNÍ CENA (CZK)</label><input type="number" min="0" value={newProductPrice} onChange={e => setNewProductPrice(e.target.value)} placeholder="0,00"/></div><div className="modal-actions"><button className="btn btn-secondary" onClick={() => setShowAddProduct(false)}>Zrušit</button><button className="btn btn-primary" onClick={addProduct}>Uložit produkt</button></div></div></div>}
    {toast && <div className="toast"><Check size={16}/>{toast}</div>}
  </div>;
}

function Stat({icon,label,value,change,note,up,warn}:{icon:React.ReactNode;label:string;value:string;change:string;note:string;up?:boolean;warn?:boolean}) { return <div className="stat-card"><div className="stat-top"><div className="stat-icon">{icon}</div><button className="icon-btn stat-more"><Ellipsis size={17}/></button></div><div className="stat-label">{label}</div><div className="stat-value">{value}</div><div className="stat-bottom"><span className={`stat-change ${warn?'change-warn':'change-up'}`}>{warn?<CircleAlert size={13}/>:<ArrowUpRight size={13}/>} {change}</span><span>{note}</span></div></div> }
function Attention({icon,title,desc,count,tone,onClick}:{icon:React.ReactNode;title:string;desc:string;count:string;tone:string;onClick:()=>void}) { return <button className="attention-item" onClick={onClick}><div className={`attention-icon ${tone}`}>{icon}</div><div className="attention-copy"><strong>{title}</strong><span>{desc}</span></div><b className="attention-number">{count}</b><ChevronRight size={15} className="muted-icon"/></button> }
function OrdersTable({orders,onSelect}:{orders:Order[];onSelect:()=>void}) { return <div className="table-wrap"><table><thead><tr><th>ČÍSLO OBJEDNÁVKY</th><th>ZÁKAZNÍK</th><th>DATUM</th><th>ČÁSTKA</th><th>STAV</th><th/></tr></thead><tbody>{orders.map(o=><tr key={o.id} onClick={onSelect} className="click-row"><td><strong className="order-id">{o.id}</strong><small className="channel-label">{o.channel}</small></td><td>{o.customer}</td><td>{o.date}</td><td><strong>{money(o.amount)}</strong></td><td><Status status={o.status}/></td><td><button className="icon-btn"><ChevronRight size={17}/></button></td></tr>)}</tbody></table>{orders.length===0&&<div className="empty-state">Žádné objednávky nebyly nalezeny.</div>}</div> }
function Status({status}:{status:string}) { const cls=status==='Nová'?'new':status==='Potvrzená'?'confirmed':status==='Připravuje se'?'preparing':'delivery'; return <span className={`status-tag ${cls}`}><i/>{status}</span> }
function BestProduct({n,name,category,qty,share}:{n:string;name:string;category:string;qty:string;share:number}) { return <div className="best-item"><div className="best-rank">{n}</div><div className="best-product-thumb"><Package size={16}/></div><div className="best-product-copy"><strong>{name}</strong><span>{category}</span><div className="progress-track"><i style={{width:`${share}%`}}/></div></div><b>{qty}</b></div> }
function RevenueChart() { const bars=[38,54,46,68,58,77,64,88,70,94,76,100]; return <div className="chart-area"><div className="chart-y-labels"><span>150 tis.</span><span>100 tis.</span><span>50 tis.</span><span>0</span></div><div className="chart-main"><div className="chart-grid-lines"><i/><i/><i/><i/></div><div className="bar-row">{bars.map((v,i)=><div className="bar-group" key={i}><div className="bar-pair"><i className="bar-prev" style={{height:`${Math.max(14,v-18)}%`}}/><i className="bar-now" style={{height:`${v}%`}}/></div><span>{['1.12.','4.12.','7.12.','10.12.','13.12.','16.12.','19.12.','22.12.','25.12.','28.12.'][i]||''}</span></div>)}</div></div></div> }
function ModulePlaceholder({active,onBack}:{active:string;onBack:()=>void}) { const descriptions:Record<string,string>={ 'Zákazníci':'Centrální evidence B2B zákazníků, kontaktních osob a dodacích adres.','Ceníky zákazníků':'Individuální prodejní ceny, akční ceny a historie změn pro každého zákazníka.','Sklad':'Příjem zboží, skladové pohyby, rezervace a upozornění na nízké zásoby.','Dodavatelé':'Evidence dodavatelů, nákupních cen, dodacích podmínek a historie nákupů.','Nákup':'Nákupní objednávky a příjem zboží od dodavatelů.','Doprava':'Plánování rozvozů, přiřazení řidičů a sledování stavu doručení.','Faktury a platby':'Vystavování faktur, evidence plateb a kontrola pohledávek.','Analytika':'Přehled tržeb, hrubého zisku, marží a výkonnosti zákazníků.','Nastavení':'Správa uživatelů, rolí, jazyků a nastavení systému.'}; return <><div className="page-heading"><div><div className="eyebrow">KING SERVICE / MODUL</div><h1>{active}</h1><p>{descriptions[active]||'Správa modulu KING SERVICE.'}</p></div></div><div className="panel coming-panel"><div className="coming-icon"><Activity size={25}/></div><div className="eyebrow">VÝVOJOVÁ FÁZE 1</div><h2>Modul připravujeme</h2><p>Tato část je součástí vývojového plánu KING SERVICE. Navazující funkce budou doplňovány po ověření základního obchodního procesu.</p><button className="btn btn-secondary" onClick={onBack}><ChevronLeft size={16}/> Zpět na dashboard</button></div></> }
