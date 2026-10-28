import {Suspense} from 'react'
import {notFound} from 'next/navigation'
import {getServerCatalog} from '@/lib/lila/server-catalog'
import {Catalog} from '@/components/lila/Catalog'
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const data=await getServerCatalog();return {title:data.categories.find(c=>c.id===slug)?.name||'دسته‌بندی'}}
export default async function CategoryPage({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const data=await getServerCatalog();if(data.error)throw new Error(data.error);if(!data.categories.some(c=>c.id===slug))notFound();return <Suspense fallback={<p className="container-lila page-container">در حال دریافت محصولات…</p>}><Catalog fixedCategory={slug}/></Suspense>}
