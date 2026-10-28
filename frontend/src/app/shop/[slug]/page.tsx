import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { notFound } from 'next/navigation'
import { getServerCatalog,getServerProduct } from '@/lib/lila/server-catalog'
import { Gallery } from '@/components/lila/Gallery'
import { PurchasePanel } from '@/components/lila/PurchasePanel'
import { ProductGrid } from '@/components/lila/ProductCard'
import { SectionHeading } from '@/components/lila/SectionHeading'
import { getPublishedStorefront } from '@/lib/published-storefront'
import { siteUrl } from '@/lib/seo'
import { productStructuredData, serializeStructuredData } from '@/lib/lila/structured-data'
export const dynamic='force-dynamic'
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const p=await getServerProduct((await params).slug)
 return {title:p?.seoTitle||p?.name||'محصول پیدا نشد',description:p?.seoDescription||p?.description,alternates:{canonical:p?'/shop/'+encodeURIComponent(p.slug):undefined},robots:p?undefined:{index:false},openGraph:p?{title:p.seoTitle||p.name,description:p.seoDescription||p.description,url:'/shop/'+encodeURIComponent(p.slug),images:[p.images[0]]}:undefined}
}
export default async function ProductPage({params}:{params:Promise<{slug:string}>}){
 const product=await getServerProduct((await params).slug)
 if(!product)notFound()
 const [{products},content]=await Promise.all([getServerCatalog(),getPublishedStorefront()])
 const related=[...products.filter(p=>p.id!==product.id&&p.category===product.category),...products.filter(p=>p.id!==product.id&&p.category!==product.category)].slice(0,6)
 return <div className="container-lila page-container product-page"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:serializeStructuredData(productStructuredData(product,siteUrl,content.brand.name))}}/><nav className="breadcrumb" aria-label="مسیر صفحه"><Link href="/">خانه</Link><ChevronLeft size={12}/><Link href="/shop">فروشگاه</Link><ChevronLeft size={12}/>{product.category&&product.categoryName&&<><Link href={'/category/'+encodeURIComponent(product.category)}>{product.categoryName}</Link><ChevronLeft size={12}/></>}<span aria-current="page">{product.name}</span></nav><div className="product-detail-grid"><Gallery product={product}/><PurchasePanel product={product}/></div><section className="related-section"><SectionHeading title="شاید اینا رو هم دوست داشته باشی" subtitle="چند انتخاب دیگه، برای حال‌وهوای تو" href="/shop"/><ProductGrid products={related}/></section></div>
}
