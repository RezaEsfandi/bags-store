import 'server-only'
import { cache } from 'react'
import { fetchServerApi } from '@/lib/server-api'
import { adaptProduct,adaptCategories,type ApiProduct,type ApiCategory } from './api-catalog'
import type { CatalogData } from './catalog-api'
export const getServerCatalog=cache(async():Promise<CatalogData>=>{
 try{
  const products=[]
  for(let page=1;page<=500;page++){
   const response=await fetchServerApi(`/products/?page=${page}&page_size=100`,{cache:'no-store',signal:AbortSignal.timeout(5000)})
   if(!response.ok)throw new Error('catalog unavailable')
   const data=await response.json();const rows:ApiProduct[]=Array.isArray(data)?data:data.results
   if(!Array.isArray(rows))throw new Error('invalid catalog')
   products.push(...rows.map(p=>adaptProduct(p)));if(!data.next)break
  }
  const categories:ApiCategory[]=[]
  for(let page=1;page<=100;page++){
   const response=await fetchServerApi(`/categories/?page=${page}&page_size=100`,{cache:'no-store',signal:AbortSignal.timeout(5000)})
   if(!response.ok)throw new Error('categories unavailable')
   const data=await response.json();categories.push(...(Array.isArray(data)?data:data.results||[]));if(!data.next)break
  }
  return {products,categories:adaptCategories(categories,products)}
 }catch{return {products:[],categories:[],error:'دریافت محصولات انجام نشد. اتصال فروشگاه را بررسی و دوباره تلاش کنید.'}}
})
export const getServerProduct=cache(async(slug:string)=>{
 const response=await fetchServerApi(`/products/${encodeURIComponent(slug)}/`,{cache:'no-store',signal:AbortSignal.timeout(8000)})
 if(response.status===404)return null
 if(!response.ok)throw new Error('دریافت اطلاعات محصول انجام نشد.')
 return adaptProduct(await response.json())
})
