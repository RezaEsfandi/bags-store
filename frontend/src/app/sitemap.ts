import type {MetadataRoute} from 'next'
import {siteUrl} from '@/lib/seo'
import {getServerCatalog} from '@/lib/lila/server-catalog'
export default async function sitemap():Promise<MetadataRoute.Sitemap>{const {products,categories}=await getServerCatalog();return ['','/shop','/about',...categories.map(c=>'/category/'+c.id),...products.map(p=>'/shop/'+p.slug)].map(path=>({url:siteUrl+path,changeFrequency:'weekly',priority:path===''?1:.7}))}
