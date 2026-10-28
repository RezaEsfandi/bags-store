import apiClient from '@/lib/api/client'
import { adaptProduct,adaptCategories,type ApiProduct,type ApiCategory } from './api-catalog'
import type { Product,CatalogCategory } from './types'
export type CatalogData={products:Product[];categories:CatalogCategory[];error?:string}
export async function fetchCatalog():Promise<CatalogData>{
 const products:Product[]=[]
 for(let page=1;page<=500;page++){
  const {data}=await apiClient.get('/products/',{params:{page,page_size:100}})
  const rows:ApiProduct[]=Array.isArray(data)?data:data.results
  if(!Array.isArray(rows))throw new Error('ساختار پاسخ محصولات معتبر نیست.')
  products.push(...rows.map(p=>adaptProduct(p)))
  if(!data.next)break
  if(page===500)throw new Error('تعداد محصولات بیشتر از محدودهٔ قابل دریافت است.')
 }
 const categories:ApiCategory[]=[]
 for(let page=1;page<=100;page++){
  const {data}=await apiClient.get('/categories/',{params:{page,page_size:100}})
  categories.push(...(Array.isArray(data)?data:data.results||[]));if(!data.next)break
 }
 return {products,categories:adaptCategories(categories,products)}
}
