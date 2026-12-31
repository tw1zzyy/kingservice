'use client';
import { useEffect, useState } from 'react';

type Customer = {
 id:string; code:string; companyName:string; email:string|null; phone:string|null; active:boolean;
 createdAt:string; users:{id:string;email:string;fullName:string;active:boolean;createdAt:string}[];
 _count:{orders:number};
};

export default function CustomersAdmin(){
 const [customers,setCustomers]=useState<Customer[]>([]);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState<string|null>(null);
 const [error,setError]=useState('');
 async function load(){
  setLoading(true);setError('');
  try{
   const r=await fetch('/api/admin/customers',{cache:'no-store'});
   const d=await r.json();
   if(!r.ok)throw new Error(d.error||'Nepodařilo se načíst zákazníky.');
   setCustomers(d);
  }catch(e){setError(e instanceof Error?e.message:'Chyba načítání.');}
  finally{setLoading(false);}
 }
 useEffect(()=>{void load();},[]);
 async function setActive(id:string,active:boolean){
  setBusy(id);setError('');
  try{
   const r=await fetch('/api/admin/customers/'+id,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({active})});
   const d=await r.json();
   if(!r.ok)throw new Error(d.error||'Nepodařilo se změnit stav účtu.');
   await load();
  }catch(e){setError(e instanceof Error?e.message:'Chyba aktualizace.');}
  finally{setBusy(null);}
 }
 return <div className="admin-customers">
  <div className="page-heading"><div><div className="eyebrow">KING SERVICE / B2B</div><h1>Zákazníci a registrace</h1><p>Prověřte žádosti firem a aktivujte přístup do zákaznického portálu.</p></div><button className="btn btn-secondary" onClick={()=>void load()} disabled={loading}>Obnovit</button></div>
  {error&&<div className="admin-error">{error}</div>}
  {loading?<div className="panel empty-state">Načítání zákazníků…</div>:customers.length===0?<div className="panel empty-state">Zatím nebyly přijaty žádné registrace.</div>:<div className="admin-customer-list">{customers.map(c=><article className="panel admin-customer" key={c.id}>
   <div className="admin-customer-main"><div><span className="eyebrow">{c.code} · {new Date(c.createdAt).toLocaleDateString('cs-CZ')}</span><h2>{c.companyName}</h2><p>{c.email||'E-mail neuveden'}{c.phone?' · '+c.phone:''}</p></div><span className={'admin-customer-status '+(c.active?'is-active':'is-pending')}>{c.active?'Aktivní':'Čeká na schválení'}</span></div>
   <div className="admin-customer-users">{c.users.map(u=><div key={u.id}><b>{u.fullName}</b><span>{u.email}</span><small>{u.active?'Uživatelský účet je aktivní':'Uživatelský účet je deaktivovaný'}</small></div>)}</div>
   <div className="admin-customer-actions"><span>Objednávky: {c._count.orders}</span>{c.active?<button className="btn btn-secondary" disabled={busy===c.id} onClick={()=>void setActive(c.id,false)}>Deaktivovat účet</button>:<button className="btn btn-primary" disabled={busy===c.id} onClick={()=>void setActive(c.id,true)}>{busy===c.id?'Ukládání…':'Schválit registraci'}</button>}</div>
  </article>)}</div>}
 </div>;
}
