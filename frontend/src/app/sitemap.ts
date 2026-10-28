import type {MetadataRoute} from 'next'
import {siteUrl} from '@/lib/seo'
import {getServerCatalog} from '@/lib/lila/server-catalog'
export default async function sitemap():Promise<MetadataRoute.Sitemap>{const {products,categories}=await getServerCatalog();return ['','/shop','/about','/contact','/faq','/shipping','/returns','/privacy',...categories.map(c=>'/category/'+encodeURIComponent(c.id)),...products.map(p=>'/shop/'+encodeURIComponent(p.slug))].map(path=>({url:siteUrl+path,changeFrequency:'weekly',priority:path===''?1:.7}))}
