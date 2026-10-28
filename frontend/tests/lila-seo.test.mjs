import test from 'node:test'
import assert from 'node:assert/strict'
import { productStructuredData, serializeStructuredData } from '../src/lib/lila/structured-data.ts'

const product = { id:'8', slug:'rose', name:'کیف رز', description:'شرح محصول', category:'handbag', categoryName:'کیف دستی', price:1000000, images:['/images/lila/rose.webp'], colors:[{id:'variant-1',name:'صورتی',hex:'#fff',stock:2,price:1200000},{id:'variant-2',name:'کرم',hex:'#eee',stock:0,price:1400000}], material:'',dimensions:'',isNew:false,trending:false,createdAt:0 }

test('product schema uses each actual variant price in rials and current stock', () => {
  const graph = productStructuredData(product, 'https://lila.example', 'لیلا')['@graph']
  assert.equal(graph[0]['@type'], 'Product')
  assert.equal(graph[0].url, 'https://lila.example/shop/rose')
  assert.deepEqual(graph[0].image, ['https://lila.example/images/lila/rose.webp'])
  assert.deepEqual(graph[0].offers.map(o => [o.priceCurrency,o.price,o.availability]), [
    ['IRR',12000000,'https://schema.org/InStock'],['IRR',14000000,'https://schema.org/OutOfStock'],
  ])
  assert.equal(graph[0].offers[0].seller.name, 'لیلا')
  assert.equal('aggregateRating' in graph[0], false)
})

test('breadcrumb lists real navigation and safely encodes path segments', () => {
  const graph = productStructuredData({...product,slug:'bag?#',category:'کیف دستی'}, 'https://lila.example/', 'لیلا')['@graph']
  assert.equal(graph[0].url, 'https://lila.example/shop/bag%3F%23')
  const crumbs = graph[1].itemListElement
  assert.deepEqual(crumbs.map(c => c.position), [1,2,3,4])
  assert.equal(crumbs[2].item, 'https://lila.example/category/%DA%A9%DB%8C%D9%81%20%D8%AF%D8%B3%D8%AA%DB%8C')
  assert.equal(crumbs[3].name, product.name)
})

test('schema does not invent offers when a product has no public variants', () => {
  const data = productStructuredData({...product,colors:[]}, 'https://lila.example', 'لیلا')['@graph'][0]
  assert.equal('offers' in data, false)
  assert.equal('review' in data, false)
})

test('inline JSON-LD cannot break out of a script tag and preserves original values', () => {
  const value = {name:'</script><script>alert(1)</script> & متن\u2028\u2029'}
  const text = serializeStructuredData(value)
  assert.equal(text.includes('<'), false)
  assert.equal(text.includes('&'), false)
  assert.deepEqual(JSON.parse(text), value)
})

test('invalid prices and non-web image URLs never become merchant offers', () => {
  const data = productStructuredData({...product,images:['javascript:alert(1)','https://cdn.example/bag.webp'],colors:[{...product.colors[0],price:NaN}]},'https://lila.example','لیلا')['@graph'][0]
  assert.deepEqual(data.image, ['https://cdn.example/bag.webp'])
  assert.equal('offers' in data, false)
})
