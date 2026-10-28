export type Color = { id: string; name: string; hex: string; stock: number; variantId?:number;filterId?:string;price?:number;originalPrice?:number;size?:string }
export type Product = {
  id: string
  backendId?: number
  slug: string
  name: string
  description: string
  seoTitle?: string
  seoDescription?: string
  price: number
  originalPrice?: number
  category: string
  categoryName?: string
  material: string
  colors: Color[]
  images: string[]
  isNew: boolean
  trending: boolean
  dimensions: string
  specifications?:Record<string,string>
  createdAt: number
}
export type CartItem = { productId: string; colorId: string; quantity: number; serverItemId?:number;variantId?:number;unavailable?:boolean;snapshot?:{name:string;slug:string;price:number;image:string;color:string} }
export type CatalogCategory = {id:string;name:string;image:string}
export type CatalogColor = {id:string;name:string;hex:string;surface?:string}
export type CatalogFilters = {
  search?: string
  category?: string
  color?: string
  material?: string
  min?: string
  max?: string
  sort?: string
  collection?: string
}
