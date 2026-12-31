import { redirect } from 'next/navigation';
import PublicSite from '../public-site';
const pages = ['catalog','equipment','offers','why-us','about','contact'];
export function generateStaticParams(){ return pages.map(slug=>({slug})); }
export default async function PublicPage({params}:{params:Promise<{slug:string}>}) {
 const {slug}=await params;
 if(slug==='become-customer'||slug==='register') redirect('/register');
 if(slug==='login') redirect('/login');
 return <PublicSite page={slug}/>;
}
