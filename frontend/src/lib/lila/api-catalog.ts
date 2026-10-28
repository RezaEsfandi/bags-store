import type { Product, CartItem, CatalogCategory } from './types'

export type ApiVariant={id:number;color?:{id:number;name:string;hex_code:string}|null;size?:{id:number;name:string}|null;price:number|string;compare_at_price?:number|string|null;available_stock?:number;stock?:number;is_active?:boolean}
export type ApiProduct={id:number;slug:string;name:string;meta_title?:string;meta_description?:string;category?:{id:number;name:string;slug:string};description?:string;short_description?:string;base_price?:number|string;is_active?:boolean;is_featured?:boolean;created_at?:string;sales_count?:number;specifications?:Record<string,unknown>;images?:{image:string;alt_text?:string}[];variants?:ApiVariant[]}
export type ApiCategory={id:number;name:string;slug:string;icon?:string|null;children?:ApiCategory[]}
export type ServerCart={items?:{id:number;quantity:number;product_name?:string;product_slug?:string;product_image?:string;variant:ApiVariant}[];total_price?:string|number;merge_warnings?:{variant_id:number;code:string}[]}
export const publicApiUrl=process.env.NEXT_PUBLIC_API_URL||'http://127.0.0.1:8200/api/v1'
export function mediaUrl(value:string|undefined|null,apiUrl=publicApiUrl):string{
 if(!value)return '/placeholder-product.svg'
 if(value.startsWith('/media/'))return new URL(value,new URL(apiUrl).origin).href
 if(value.startsWith('/')&&!value.startsWith('//'))return value
 try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)?url.href:'/placeholder-product.svg'}catch{return '/placeholder-product.svg'}
}
export function isLocalMedia(src:string){try{return ['localhost','127.0.0.1','[::1]'].includes(new URL(src).hostname)}catch{return false}}
const colorNames:Record<string,string>={'صورتی':'pink','یاسی':'lilac','کرم':'cream','مشکی':'black','قهوه‌ای':'brown','قهوه ای':'brown','آبی':'blue'}
const amount=(value:unknown,fallback=0)=>Number.isFinite(Number(value))&&Number(value)>=0?Math.round(Number(value)):fallback
export function adaptProduct(value:ApiProduct,apiUrl=publicApiUrl):Product{
 const variants=(value.variants||[]).filter(v=>v.is_active!==false)
 const selected=[...variants].sort((a,b)=>Number((b.available_stock??b.stock??0)>0)-Number((a.available_stock??a.stock??0)>0)||amount(a.price)-amount(b.price)||a.id-b.id)[0]
 const specs=value.specifications||{},createdAt=Date.parse(value.created_at||'')||0
 return {id:String(value.id),backendId:value.id,slug:value.slug,name:value.name,category:value.category?.slug||'',categoryName:value.category?.name,
 seoTitle:value.meta_title||undefined,seoDescription:value.meta_description||undefined,
 description:value.description||value.short_description||'',price:amount(selected?.price,amount(value.base_price)),originalPrice:selected?.compare_at_price&&amount(selected.compare_at_price)>amount(selected.price)?amount(selected.compare_at_price):undefined,
 material:String(specs['جنس']||specs.material||''),dimensions:String(specs['ابعاد']||specs.dimensions||''),specifications:Object.fromEntries(Object.entries(specs).filter(([key,value])=>!['is_new','lila_id'].includes(key)&&typeof value==='string').map(([key,value])=>[key==='material'?'جنس':key==='dimensions'?'ابعاد':key,String(value)])),createdAt,isNew:specs.is_new===true||Date.now()-createdAt<30*86400000,trending:!!value.is_featured||!!value.sales_count,
 images:value.images?.length?value.images.map(i=>mediaUrl(i.image,apiUrl)):['/placeholder-product.svg'],
 colors:variants.map(v=>({id:`variant-${v.id}`,variantId:v.id,name:v.color?.name||'بدون رنگ',hex:v.color?.hex_code||'#D9CBB9',filterId:v.color?(colorNames[v.color.name]||`color-${v.color.id}`):'none',size:v.size?.name,stock:Math.max(0,amount(v.available_stock??v.stock)),price:amount(v.price),originalPrice:v.compare_at_price&&amount(v.compare_at_price)>amount(v.price)?amount(v.compare_at_price):undefined})),
 }
}
export function adaptCategories(values:ApiCategory[],products:Product[],apiUrl=publicApiUrl):CatalogCategory[]{
 return values.flatMap(c=>[{id:c.slug,name:c.name,image:c.icon?mediaUrl(c.icon,apiUrl):products.find(p=>p.category===c.slug)?.images[0]||'/placeholder-product.svg'},...adaptCategories(c.children||[],products,apiUrl)])
}
export function mapServerCart(value:ServerCart,products:Product[]):CartItem[]{
 return (value.items||[]).flatMap(item=>{
  if(!Number.isInteger(item.id)||!Number.isInteger(item.quantity)||item.quantity<1)return []
  const product=products.find(p=>p.colors.some(c=>c.variantId===item.variant.id)),color=product?.colors.find(c=>c.variantId===item.variant.id)
  if(product&&color)return [{productId:product.id,colorId:color.id,variantId:color.variantId,serverItemId:item.id,quantity:item.quantity}]
  if(!item.product_name)return []
  return [{productId:`unavailable-${item.variant.id}`,colorId:`variant-${item.variant.id}`,variantId:item.variant.id,serverItemId:item.id,quantity:item.quantity,unavailable:true,snapshot:{name:item.product_name,slug:item.product_slug||'',price:amount(item.variant.price),image:mediaUrl(item.product_image),color:item.variant.color?.name||''}}]
 })
}
