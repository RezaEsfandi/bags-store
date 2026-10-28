import test from 'node:test'
import assert from 'node:assert/strict'
import { adaptProduct, adaptCategories, mapServerCart } from '../src/lib/lila/api-catalog.ts'
import { cartTotals, filterProducts } from '../src/lib/lila/commerce.ts'

test('published product SEO fields survive API adaptation',()=>{
 const product=adaptProduct({...apiProduct,meta_title:'عنوان اختصاصی',meta_description:'توضیح اختصاصی'})
 assert.equal(product.seoTitle,'عنوان اختصاصی')
 assert.equal(product.seoDescription,'توضیح اختصاصی')
})

const apiProduct={id:77,slug:'admin-bag',name:'کیف مدیر',category:{id:4,name:'کیف دستی',slug:'handbag'},description:'محصول مدیریت',base_price:'900000',is_active:true,is_featured:true,created_at:'2026-10-01T00:00:00Z',specifications:{'جنس':'چرم','ابعاد':'۲۰ در ۳۰'},images:[{image:'/media/products/bag.webp',alt_text:'نمای کامل'}],variants:[{id:501,color:{id:3,name:'صورتی',hex_code:'#DFA0B6'},size:null,price:'1250000',compare_at_price:'1500000',available_stock:3,is_active:true},{id:502,color:{id:3,name:'صورتی',hex_code:'#DFA0B6'},size:{id:2,name:'بزرگ'},price:'1700000',available_stock:1,is_active:true},{id:503,color:null,size:null,price:'1',available_stock:100,is_active:false}]}
test('API adapter preserves distinct variants, real prices and media origin',()=>{
 const p=adaptProduct(apiProduct,'http://127.0.0.1:8200/api/v1')
 assert.equal(p.id,'77');assert.equal(p.backendId,77);assert.equal(p.price,1250000)
 assert.equal(p.material,'چرم');assert.equal(p.images[0],'http://127.0.0.1:8200/media/products/bag.webp')
 assert.deepEqual(p.colors.map(c=>c.variantId),[501,502]);assert.notEqual(p.colors[0].id,p.colors[1].id)
 assert.equal(p.colors[1].size,'بزرگ');assert.equal(p.colors[0].filterId,'pink')
 assert.equal(filterProducts([p],{color:'pink'}).length,1)
})
test('server cart totals use the selected variant rather than minimum product price',()=>{
 const p=adaptProduct(apiProduct,'http://localhost:8200/api/v1')
 const cart=mapServerCart({items:[{id:19,quantity:1,variant:{id:502,price:'1700000'}}]},[p])
 assert.equal(cart[0].serverItemId,19)
 assert.equal(cartTotals(cart,[p]).subtotal,1700000)
})
test('unavailable products remain browseable without inventing stock or images',()=>{
 const p=adaptProduct({...apiProduct,variants:[],images:[]},'http://localhost:8200/api/v1')
 assert.equal(p.colors.length,0);assert.equal(p.images[0],'/placeholder-product.svg')
 assert.equal(mapServerCart({items:[{id:1,quantity:2,variant:{id:999}}]},[p]).length,0)
})
test('admin category trees and imagery are represented dynamically',()=>{
 const p=adaptProduct(apiProduct,'http://localhost:8200/api/v1')
 const categories=adaptCategories([{id:4,name:'دستی',slug:'handbag',children:[{id:9,name:'جدید مدیر',slug:'custom',children:[]}]}],[p],'http://localhost:8200/api/v1')
 assert.deepEqual(categories.map(c=>c.id),['handbag','custom'])
 assert.equal(categories[0].image,p.images[0])
})
