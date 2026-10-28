import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'
import axios from 'axios'

const product = { id: '7', backendId: 7, slug: 'bag', name: 'Bag', price: 100, category: 'bags', material: '', description: '', dimensions: '', createdAt: 1, images: ['/bag.webp'], isNew: false, trending: false, colors: [{ id: 'variant-71', variantId: 71, name: 'Pink', hex: '#aaa', stock: 10, price: 100 }] }
const guestRow = { productId: '7', colorId: 'variant-71', quantity: 3 }
const moduleUrl = source => `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
async function until(predicate, message) {
  const deadline = Date.now() + 1000
  while (!predicate()) { if (Date.now() > deadline) throw new Error(message); await delay(2) }
}

async function fixture(t, saved) {
  const carts = new Map(), wishes = new Map(), calls = [], pauses = [], failures = []
  const session = { token: null, revision: 0 }
  const values = new Map(saved ? [['lila-commerce-v2', JSON.stringify({ version: 2, state: saved })]] : [])
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) }
  const cart = user => ({ items: [...(carts.get(user) || new Map())].map(([variantId, quantity]) => ({ id: user * 1000 + variantId, quantity, product_name: 'Bag', variant: { id: variantId, price: 100, available_stock: 10 } })) })
  const wishlist = user => ({ results: [...(wishes.get(user) || new Set())].map(id => ({ id: user * 1000 + id, product: { id } })), next: null })
  const server = createServer(async (req, res) => {
    try {
      let raw = ''; for await (const chunk of req) raw += chunk
      const body = raw ? JSON.parse(raw) : {}, url = new URL(req.url, 'http://fixture'), path = url.pathname
      const user = Number(req.headers.authorization?.replace('Bearer account-', ''))
      calls.push({ user, path, method: req.method, body })
      if (!carts.has(user)) carts.set(user, new Map())
      if (!wishes.has(user)) wishes.set(user, new Set())
      let data, status = 200
      const failureIndex = failures.findIndex(row => row.method === req.method && row.path === path)
      if (failureIndex >= 0) { failures.splice(failureIndex, 1); status = 400; data = { error: 'Insufficient stock' } }
      else if (path === '/cart/merge/') { for (const row of body.items) carts.get(user).set(row.variant_id, Math.max(carts.get(user).get(row.variant_id) || 0, row.quantity)); data = cart(user) }
      else if (path === '/cart/' && req.method === 'POST') { carts.get(user).set(body.variant_id, (carts.get(user).get(body.variant_id) || 0) + body.quantity); data = cart(user) }
      else if (path === '/cart/update_item/') { carts.get(user).set(body.item_id % 1000, body.quantity); data = cart(user) }
      else if (path === '/cart/remove_item/') { carts.get(user).delete(Number(url.searchParams.get('item_id')) % 1000); data = cart(user) }
      else if (path === '/cart/') data = cart(user)
      else if (path === '/wishlist/' && req.method === 'POST') { wishes.get(user).add(body.product_id); data = wishlist(user) }
      else if (path === '/wishlist/') data = wishlist(user)
      else if (path.startsWith('/wishlist/') && req.method === 'DELETE') { wishes.get(user).delete(Number(path.split('/')[2]) % 1000); data = {} }
      else { status = 404; data = {} }
      const index = pauses.findIndex(row => row.method === req.method && row.path === path && row.user === user)
      if (index >= 0) { const pause = pauses.splice(index, 1)[0]; pause.start(); await pause.promise }
      if (!res.destroyed) res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(data))
    } catch { if (!res.destroyed) res.writeHead(500).end('{}') }
  })
  server.listen(0, '127.0.0.1'); await once(server, 'listening')
  t.after(async () => { for (const pause of pauses) pause.release(); server.closeAllConnections(); await new Promise(resolve => server.close(resolve)) })
  const client = axios.create({ baseURL: `http://127.0.0.1:${server.address().port}`, timeout: 2000 })
  client.interceptors.request.use(config => { if (session.token) config.headers.Authorization = `Bearer ${session.token}`; return config })
  globalThis.localStorage = storage
  const key = `__shopping${Math.random().toString(36).slice(2)}`
  globalThis[key] = { client, storage, session }
  t.after(() => { delete globalThis[key] })
  const authUrl = moduleUrl(`const session=globalThis.${key}.session;export const getAuthToken=()=>session.token;export const getSessionRevision=()=>session.revision;export const subscribeSessionChanges=()=>()=>{};`)
  const clientUrl = moduleUrl(`export default globalThis.${key}.client;`)
  const source = await readFile(new URL('../src/store/lila-store.ts', import.meta.url), 'utf8')
  let compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText
  const imports = { 'zustand': import.meta.resolve('zustand'), 'zustand/middleware': import.meta.resolve('zustand/middleware'), '@/lib/api/client': clientUrl, '@/lib/api/auth': authUrl, '@/lib/lila/commerce': new URL('../src/lib/lila/commerce.ts', import.meta.url).href, '@/lib/lila/api-catalog': new URL('../src/lib/lila/api-catalog.ts', import.meta.url).href }
  for (const [name, url] of Object.entries(imports)) compiled = compiled.replaceAll(`'${name}'`, `'${url}'`)
  const storeModuleUrl = moduleUrl(compiled), storeModule = await import(storeModuleUrl)
  const reload = () => storeModule.createLilaStore({ client, storage, getToken: () => session.token, getSessionRevision: () => session.revision })
  const store = reload()
  const pause = (method, path, user) => {
    let release, start
    const row = { method, path, user, promise: new Promise(resolve => { release = resolve }), started: new Promise(resolve => { start = resolve }), start: () => start(), release: () => release() }
    pauses.push(row); t.after(row.release); return row
  }
  return { store, reload, client, storage, session, calls, carts, wishes, failures, pause, login: id => { session.token = `account-${id}`; session.revision++ }, persisted: () => JSON.parse(values.get('lila-commerce-v2')).state, imports, storeModuleUrl }
}

async function providerModule(f) {
  const source = await readFile(new URL('../src/components/lila/CatalogProvider.tsx', import.meta.url), 'utf8')
  let compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX } }).outputText
  const imports = { ...f.imports, react: import.meta.resolve('react'), 'react/jsx-runtime': import.meta.resolve('react/jsx-runtime'), '@tanstack/react-query': import.meta.resolve('@tanstack/react-query'), '@/store/lila-store': f.storeModuleUrl, '@/store/authStore': moduleUrl('export const useAuthStore=()=>{};'), '@/lib/lila/catalog-api': moduleUrl('export const fetchCatalog=()=>{throw new Error("unexpected catalog fetch")};') }
  imports['@/lib/use-hydrated'] = new URL('../src/lib/use-hydrated.ts', import.meta.url).href
  for (const [name, url] of Object.entries(imports)) compiled = compiled.replaceAll(`'${name}'`, `'${url}'`).replaceAll(`"${name}"`, `'${url}'`)
  return import(moduleUrl(compiled))
}

test('provider initializes storage before applying an available catalog', async t => {
  const f = await fixture(t, { cart: [guestRow], wishlist: ['7'] })
  const provider = await providerModule(f)
  assert.equal(typeof provider.hydrateCatalogStore, 'function')
  await provider.hydrateCatalogStore(f.store, () => ({ products: [product], categories: [] }))
  assert.equal(f.store.getState().catalogLoaded, true)
  assert.deepEqual(f.store.getState().cart, [guestRow])
  assert.deepEqual(f.persisted().cart, [guestRow])
})

test('provider leaves guest storage intact when the latest catalog is unavailable', async t => {
  const f = await fixture(t, { cart: [guestRow], wishlist: ['7'] })
  const provider = await providerModule(f)
  assert.equal(typeof provider.hydrateCatalogStore, 'function')
  await provider.hydrateCatalogStore(f.store, () => ({ products: [], categories: [], error: 'offline' }))
  assert.equal(f.store.getState().catalogLoaded, false)
  assert.deepEqual(f.persisted().cart, [guestRow])
  assert.deepEqual(f.persisted().wishlist, ['7'])
})

test('provider reads the latest successful catalog after asynchronous hydration', async t => {
  const f = await fixture(t, { cart: [guestRow], wishlist: ['7'] })
  const provider = await providerModule(f)
  const storage = f.store.persist.getOptions().storage
  let release
  const gate = new Promise(resolve => { release = resolve })
  f.store.persist.setOptions({ storage: { ...storage, getItem: async key => { await gate; return storage.getItem(key) } } })
  let catalog = { products: [], categories: [], error: 'offline' }
  const initialization = provider.hydrateCatalogStore(f.store, () => catalog)
  catalog = { products: [product], categories: [] }
  release(); await initialization
  assert.equal(f.store.getState().catalogLoaded, true)
  assert.deepEqual(f.store.getState().cart, [guestRow])
})

test('unavailable catalog hydration preserves guest selections until a successful catalog arrives', async t => {
  const f = await fixture(t, { cart: [guestRow], wishlist: ['7'] })
  await f.store.persist.rehydrate()
  assert.deepEqual(f.store.getState().cart, [guestRow])
  assert.deepEqual(f.store.getState().wishlist, ['7'])
  assert.equal(f.store.getState().catalogLoaded, false)
  f.store.getState().setCatalog([product])
  assert.deepEqual(f.store.getState().cart, [guestRow])
  f.store.getState().setCatalog([])
  assert.deepEqual(f.store.getState().cart, [])
})

test('sync claims guest ownership before the request so private state cannot persist as guest', async t => {
  const f = await fixture(t)
  f.store.getState().setCatalog([product]); await f.store.getState().add(product, 'variant-71', 3)
  f.login(1)
  const gate = f.pause('POST', '/cart/merge/', 1)
  const sync = f.store.getState().syncAccount(1)
  await gate.started
  assert.equal(f.store.getState().accountId, 1)
  assert.deepEqual(f.persisted().cart, [])
  gate.release(); await sync
  assert.equal(f.store.getState().cart[0].quantity, 3)
})

test('queued mutations keep checkout syncing continuously until every request completes', async t => {
  const f = await fixture(t); f.login(1); f.store.getState().setCatalog([product]); await f.store.getState().syncAccount(1)
  const first = f.pause('POST', '/cart/', 1), second = f.pause('POST', '/cart/', 1)
  const flags = [], unsubscribe = f.store.subscribe(state => flags.push(state.syncing))
  t.after(unsubscribe)
  const a = f.store.getState().add(product, 'variant-71', 1), b = f.store.getState().add(product, 'variant-71', 1)
  const immediatelyBusy = f.store.getState().syncing
  await first.started; first.release(); await second.started
  assert.equal(immediatelyBusy, true)
  assert.equal(flags.includes(false), false)
  second.release(); assert.deepEqual(await Promise.all([a, b]), [true, true])
  assert.equal(f.store.getState().syncing, false)
  assert.equal(f.store.getState().cart[0].quantity, 2)
})

test('account switch detaches an old queue and discards its delayed mutation response', async t => {
  const f = await fixture(t); f.login(1); f.store.getState().setCatalog([product]); await f.store.getState().syncAccount(1)
  const gate = f.pause('POST', '/cart/', 1)
  const old = f.store.getState().add(product, 'variant-71', 1)
  await gate.started
  const abandoned = f.store.getState().add(product, 'variant-71', 2)
  f.login(2); f.store.getState().disconnectAccount(); await f.store.getState().syncAccount(2)
  const current = f.store.getState().add(product, 'variant-71', 3)
  await until(() => f.carts.get(2)?.get(71) === 3, 'new account was blocked by previous account queue')
  assert.equal(await current, true)
  gate.release(); assert.equal(await old, false); assert.equal(await abandoned, false)
  assert.equal(f.store.getState().accountId, 2)
  assert.equal(f.store.getState().cart[0].quantity, 3)
  assert.equal(f.carts.get(1).get(71), 1)
})

test('wishlist toggle cannot continue its old request chain using the next account token', async t => {
  const f = await fixture(t); f.login(1); f.store.getState().setCatalog([product]); await f.store.getState().syncAccount(1)
  const gate = f.pause('GET', '/wishlist/', 1)
  const old = f.store.getState().toggleWish('7'); await gate.started
  f.login(2); f.store.getState().disconnectAccount(); await f.store.getState().syncAccount(2)
  gate.release(); assert.equal(await old, false)
  assert.equal(f.wishes.get(2).size, 0)
  assert.equal(f.calls.some(call => call.user === 2 && call.method === 'POST' && call.path === '/wishlist/'), false)
  assert.deepEqual(f.store.getState().wishlist, [])
})

test('sync retries reuse MAX merge and idempotent wishlist additions after a partial failure', async t => {
  const f = await fixture(t)
  f.store.getState().setCatalog([product]); await f.store.getState().add(product, 'variant-71', 3); await f.store.getState().toggleWish('7')
  f.login(1); f.carts.set(1, new Map([[71, 1]])); f.wishes.set(1, new Set([7]))
  f.failures.push({ method: 'GET', path: '/wishlist/' })
  await f.store.getState().syncAccount(1)
  assert.ok(f.store.getState().error)
  await f.store.getState().syncAccount(1)
  assert.equal(f.store.getState().cart[0].quantity, 3)
  assert.deepEqual(f.store.getState().wishlist, ['7'])
  assert.equal(f.carts.get(1).get(71), 3)
  assert.equal(f.wishes.get(1).size, 1)
  assert.equal(f.store.getState().error, null)
})

test('session revision rejects delayed data before provider disconnect runs', async t => {
  const f = await fixture(t); f.login(1); f.store.getState().setCatalog([product]); await f.store.getState().syncAccount(1)
  const gate = f.pause('POST', '/cart/', 1)
  const old = f.store.getState().add(product, 'variant-71', 4); await gate.started
  f.login(2); gate.release(); assert.equal(await old, false)
  assert.deepEqual(f.store.getState().cart, [])
})

test('rehydration never overwrites a synchronized private cart with guest storage', async t => {
  const f = await fixture(t); f.login(1); f.carts.set(1, new Map([[71, 2]])); f.store.getState().setCatalog([product]); await f.store.getState().syncAccount(1)
  await f.store.persist.rehydrate()
  assert.equal(f.store.getState().accountId, 1)
  assert.equal(f.store.getState().cart[0]?.quantity, 2)
  assert.deepEqual(f.persisted().cart, [])
})

test('switching directly during initial synchronization cannot merge the first account selections again', async t => {
  const f = await fixture(t)
  f.store.getState().setCatalog([product]); await f.store.getState().add(product, 'variant-71', 3); await f.store.getState().toggleWish('7')
  f.login(1)
  const gate = f.pause('POST', '/cart/merge/', 1)
  const old = f.store.getState().syncAccount(1); await gate.started
  f.login(2); await f.store.getState().syncAccount(2)
  gate.release(); await old
  assert.equal(f.store.getState().accountId, 2)
  assert.deepEqual(f.store.getState().cart, [])
  assert.deepEqual(f.store.getState().wishlist, [])
  assert.equal(f.calls.some(call => call.user === 2 && call.path === '/cart/merge/'), false)
  assert.equal(f.wishes.get(1).size, 0)
  assert.equal(f.wishes.get(2).size, 0)
  assert.deepEqual(f.persisted().cart, [])
})

test('rapid wishlist toggles serialize to the requested final server state', async t => {
  const f = await fixture(t); f.login(1); f.store.getState().setCatalog([product]); await f.store.getState().syncAccount(1)
  assert.deepEqual(await Promise.all([f.store.getState().toggleWish('7'), f.store.getState().toggleWish('7')]), [true, true])
  assert.deepEqual(f.store.getState().wishlist, [])
  assert.equal(f.wishes.get(1).size, 0)
  assert.equal(f.store.getState().syncing, false)
})

test('failed initial guest migration survives reload without becoming guest selections', async t => {
  const f = await fixture(t)
  f.store.getState().setCatalog([product]); await f.store.getState().add(product, 'variant-71', 3); await f.store.getState().toggleWish('7')
  f.login(1)
  const offline = f.client.interceptors.request.use(() => { throw new Error('offline before reaching server') })
  await f.store.getState().syncAccount(1)
  f.client.interceptors.request.eject(offline)
  assert.ok(f.store.getState().error)
  assert.equal(f.calls.length, 0)
  assert.deepEqual(f.persisted().cart, [])
  assert.deepEqual(f.persisted().wishlist, [])

  const reloaded = f.reload()
  await reloaded.persist.rehydrate()
  assert.deepEqual(reloaded.getState().cart, [])
  assert.deepEqual(reloaded.getState().wishlist, [])
  // An unavailable catalog must not consume the claimed selections.
  await reloaded.getState().syncAccount(1)
  assert.equal(reloaded.getState().catalogLoaded, false)
  reloaded.getState().setCatalog([product])
  await reloaded.getState().syncAccount(1)
  assert.equal(reloaded.getState().cart[0]?.quantity, 3)
  assert.deepEqual(reloaded.getState().wishlist, ['7'])
  assert.equal(f.carts.get(1).get(71), 3)
  assert.equal(f.wishes.get(1).size, 1)
})

test('partially accepted guest migration retries after reload without adding quantities again', async t => {
  const f = await fixture(t)
  f.store.getState().setCatalog([product]); await f.store.getState().add(product, 'variant-71', 3); await f.store.getState().toggleWish('7')
  f.login(1); f.carts.set(1, new Map([[71, 1]]))
  f.failures.push({ method: 'POST', path: '/wishlist/' })
  await f.store.getState().syncAccount(1)
  assert.ok(f.store.getState().error)
  assert.equal(f.carts.get(1).get(71), 3)
  assert.equal(f.wishes.get(1).size, 0)

  const reloaded = f.reload()
  await reloaded.persist.rehydrate(); reloaded.getState().setCatalog([product])
  await reloaded.getState().syncAccount(1)
  assert.equal(reloaded.getState().cart[0]?.quantity, 3)
  assert.deepEqual(reloaded.getState().wishlist, ['7'])
  assert.equal(f.wishes.get(1).size, 1)
  // Once accepted, a later server removal must not be undone by a stale claim.
  f.carts.get(1).clear(); f.wishes.get(1).clear()
  const completedReload = f.reload()
  await completedReload.persist.rehydrate(); completedReload.getState().setCatalog([product])
  await completedReload.getState().syncAccount(1)
  assert.deepEqual(completedReload.getState().cart, [])
  assert.deepEqual(completedReload.getState().wishlist, [])
})

test('failed guest migration stays claimed across logout and another account synchronization', async t => {
  const f = await fixture(t)
  f.store.getState().setCatalog([product]); await f.store.getState().add(product, 'variant-71', 3); await f.store.getState().toggleWish('7')
  f.login(1); f.failures.push({ method: 'POST', path: '/cart/merge/' })
  await f.store.getState().syncAccount(1)
  f.session.token = null; f.session.revision++; f.store.getState().disconnectAccount()
  assert.deepEqual(f.store.getState().cart, [])
  assert.deepEqual(f.store.getState().wishlist, [])

  const reloaded = f.reload()
  await reloaded.persist.rehydrate(); reloaded.getState().setCatalog([product])
  f.login(2); await reloaded.getState().syncAccount(2)
  assert.deepEqual(reloaded.getState().cart, [])
  assert.deepEqual(reloaded.getState().wishlist, [])
  assert.equal(f.carts.get(2).size, 0)
  assert.equal(f.wishes.get(2).size, 0)
  f.login(1); await reloaded.getState().syncAccount(1)
  assert.equal(reloaded.getState().cart[0]?.quantity, 3)
  assert.deepEqual(reloaded.getState().wishlist, ['7'])
})

test('cart refresh reports failures to checkout and later queued work can recover', async t => {
  const f = await fixture(t); f.login(1); f.store.getState().setCatalog([product]); await f.store.getState().syncAccount(1)
  f.failures.push({ method: 'GET', path: '/cart/' })
  await assert.rejects(f.store.getState().refreshCart())
  assert.ok(f.store.getState().error)
  assert.equal(f.store.getState().syncing, false)
  assert.equal(await f.store.getState().add(product, 'variant-71', 2), true)
  assert.equal(f.store.getState().cart[0].quantity, 2)
  assert.equal(f.store.getState().error, null)
  assert.equal(f.store.getState().syncing, false)
})
