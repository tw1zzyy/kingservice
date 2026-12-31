import PublicSite from '../public-site';
const pages = ['catalog','equipment','offers','why-us','become-customer','about','contact','login','register'];
export function generateStaticParams(){ return pages.map(slug=>({slug})); }
export default async function PublicPage({params}:{params:Promise<{slug:string}>}) { const {slug}=await params; return <PublicSite page={slug}/>; }
