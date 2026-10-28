import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'
import axios from 'axios'
import { QueryClient } from '@tanstack/react-query'
import * as auth from '../src/lib/api/auth.ts'

test('Persian and Arabic OTP and telephone digits become ASCII', () => {
  assert.equal(typeof auth.normalizeAuthDigits, 'function')
  assert.equal(auth.normalizeAuthDigits('۰۹۱۲ ٣٤٥٦٧٨٩'), '0912 3456789')
})

test('login return path rejects browser URL normalization escapes and auth loops', () => {
  assert.equal(typeof auth.safeInternalRedirect, 'function')
  for (const value of ['//evil.test', '/\\evil.test', '/%5cevil.test', '/%2fevil.test', '/\nevil.test', 'https://evil.test', '/auth/login?redirect=/shop', '/shop/../auth/login']) {
    assert.equal(auth.safeInternalRedirect(value), '/profile', value)
  }
  assert.equal(auth.safeInternalRedirect('/checkout?coupon=hello#address'), '/checkout?coupon=hello#address')
})

test('server throttling honours Retry-After seconds and HTTP dates', () => {
  assert.equal(typeof auth.authRetryDelay, 'function')
  assert.equal(auth.authRetryDelay({ response: { headers: { 'retry-after': '45' } } }), 45)
  assert.equal(auth.authRetryDelay({ response: { headers: { 'retry-after': new Date(65000).toUTCString() } } }, 5000), 60)
  assert.equal(auth.authRetryDelay({ response: { status: 429 } }), 60)
  assert.equal(auth.authRetryDelay({ response: { status: 400 } }), 0)
})

const memory = new Map()
globalThis.window = new EventTarget()
globalThis.localStorage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value), removeItem: key => memory.delete(key) }

async function createAuthStore() {
  const source = await readFile(new URL('../src/store/authStore.ts', import.meta.url), 'utf8')
  let output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText
  for (const [name, url] of Object.entries({ zustand: import.meta.resolve('zustand'), 'zustand/middleware': import.meta.resolve('zustand/middleware'), '@/lib/api/auth': new URL('../src/lib/api/auth.ts', import.meta.url).href })) output = output.replaceAll(`'${name}'`, `'${url}'`)
  return (await import(`data:text/javascript;base64,${Buffer.from(output).toString('base64')}`)).useAuthStore
}

const authStore = createAuthStore()
const account = id => ({ id, mobile: `account-${id}`, full_name: '', email: '' })
async function otherTab() {
  return import(`${new URL('../src/lib/api/auth.ts', import.meta.url).href}?tab=${Math.random()}`)
}

async function catalogSessionObserver() {
  const source = await readFile(new URL('../src/components/lila/CatalogProvider.tsx', import.meta.url), 'utf8')
  let output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX } }).outputText
  const stub = code => `data:text/javascript;base64,${Buffer.from(code).toString('base64')}`
  const imports = {
    react: import.meta.resolve('react'), 'react/jsx-runtime': import.meta.resolve('react/jsx-runtime'), '@tanstack/react-query': import.meta.resolve('@tanstack/react-query'),
    '@/lib/api/auth': new URL('../src/lib/api/auth.ts', import.meta.url).href,
    '@/lib/lila/catalog-api': stub('export const fetchCatalog=()=>{};'), '@/store/lila-store': stub('export const useLilaStore={};'),
    '@/store/authStore': stub('export const useAuthStore=()=>{};'), '@/lib/api/client': stub('export default {};'), '@/lib/use-hydrated': stub('export const useHydrated=()=>true;'),
  }
  for (const [name, url] of Object.entries(imports)) output = output.replaceAll(`'${name}'`, `'${url}'`).replaceAll(`"${name}"`, `'${url}'`)
  return (await import(stub(output))).observeCatalogSession
}

test('session changes synchronously cancel private queries and disconnect only private shopping state', async () => {
  const store = await authStore
  store.getState().login('access-a', 'refresh-a', account(1))
  const observe = await catalogSessionObserver()
  assert.equal(typeof observe, 'function')
  const client = new QueryClient()
  client.setQueryData(['lila-catalog'], { public: true })
  client.setQueryData(['profile'], { owner: 1 })
  let aborted = false, disconnects = 0
  const shopping = { accountId: 1, disconnectAccount: () => { disconnects++; shopping.accountId = null } }
  const pending = client.fetchQuery({ queryKey: ['orders'], queryFn: ({ signal }) => new Promise((_resolve, reject) => { signal.addEventListener('abort', () => { aborted = true; reject(new Error('aborted')) }) }) })
  void pending.catch(() => {})
  const unsubscribe = observe(client, { getState: () => shopping })
  try {
    const remote = await otherTab()
    remote.setAuthToken('access-b'); remote.setRefreshToken('refresh-b'); remote.setUser(account(2))
    auth.getSessionRevision()
    assert.equal(aborted, true)
    assert.equal(client.getQueryData(['profile']), undefined)
    assert.equal(client.getQueryState(['orders']), undefined)
    assert.deepEqual(client.getQueryData(['lila-catalog']), { public: true })
    assert.equal(disconnects, 1)
    remote.removeAuthToken()
    auth.getSessionRevision()
    assert.equal(disconnects, 1, 'guest state survives a later session transition')
    await assert.rejects(pending)
  } finally { unsubscribe(); client.clear(); auth.removeAuthToken() }
})

test('an undispatched cross-tab account switch updates auth and rejects the stale screen request', async () => {
  const store = await authStore
  store.getState().login('access-a', 'refresh-a', account(1))
  const revision = auth.getSessionRevision()
  const remote = await otherTab()
  remote.setAuthToken('access-b'); remote.setRefreshToken('refresh-b'); remote.setUser(account(2))
  const client = await createClient()
  const requests = []
  client.defaults.adapter = config => {
    requests.push({ token: config.headers.Authorization, user: store.getState().user?.id })
    return Promise.resolve({ status: 200, data: {}, headers: {}, config })
  }
  let changes = 0
  const unsubscribe = auth.subscribeSessionChanges(() => changes++)
  try {
    await assert.rejects(client.post('/cart/', { variant_id: 71, quantity: 1 }), /Session changed/)
    assert.equal(requests.length, 0)
    assert.equal(store.getState().user?.id, 2)
    assert.equal(store.getState().isAuthenticated, true)
    assert.ok(auth.getSessionRevision() > revision)
    assert.equal(changes, 1)
    await client.get('/orders/')
    assert.deepEqual(requests, [{ token: 'Bearer access-b', user: 2 }])
  } finally { unsubscribe(); auth.removeAuthToken() }
})

test('cross-tab token rotation preserves identity and pending private responses', async () => {
  const store = await authStore
  store.getState().login('access-a', 'refresh-a', account(1))
  const revision = auth.getSessionRevision()
  const client = await createClient()
  let finish
  client.defaults.adapter = config => new Promise(resolve => { finish = () => resolve({ status: 200, data: { owner: 1 }, headers: {}, config }) })
  const request = client.get('/orders/')
  while (!finish) await new Promise(resolve => setTimeout(resolve, 1))
  const remote = await otherTab()
  remote.setAuthToken('rotated-access'); remote.setRefreshToken('rotated-refresh', true)
  let changes = 0
  const unsubscribe = auth.subscribeSessionChanges(() => changes++)
  try {
    finish()
    assert.deepEqual((await request).data, { owner: 1 })
    assert.equal(auth.getSessionRevision(), revision)
    assert.equal(changes, 0)
    assert.equal(store.getState().user?.id, 1)
  } finally { unsubscribe(); auth.removeAuthToken() }
})

test('a cross-tab storage event clears logged-out auth without another request', async () => {
  const store = await authStore
  store.getState().login('access-a', 'refresh-a', account(1))
  const remote = await otherTab()
  remote.removeAuthToken()
  try {
    window.dispatchEvent(Object.assign(new Event('storage'), { key: null, storageArea: localStorage }))
    assert.equal(store.getState().isAuthenticated, false)
    assert.equal(store.getState().user, null)
  } finally { auth.removeAuthToken() }
})

test('an external account switch invalidates a delayed private response before the storage event', async () => {
  const store = await authStore
  store.getState().login('access-a', 'refresh-a', account(1))
  const client = await createClient()
  let finish
  client.defaults.adapter = config => new Promise(resolve => { finish = () => resolve({ status: 200, data: { owner: 1 }, headers: {}, config }) })
  const request = client.get('/orders/')
  while (!finish) await new Promise(resolve => setTimeout(resolve, 1))
  const remote = await otherTab()
  remote.setAuthToken('access-b'); remote.setRefreshToken('refresh-b'); remote.setUser(account(2))
  try {
    finish()
    await assert.rejects(request, /Session changed/)
    assert.equal(store.getState().user?.id, 2)
  } finally { auth.removeAuthToken() }
})

async function createClient() {
  const source = await readFile(new URL('../src/lib/api/client.ts', import.meta.url), 'utf8')
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2020 } }).outputText
    .replace(/from ['"]\.\/auth['"]/, `from '${new URL('../src/lib/api/auth.ts', import.meta.url).href}'`)
    .replace(/from ['"]axios['"]/, `from '${new URL('../node_modules/axios/index.js', import.meta.url).href}'`)
  return (await import(`data:text/javascript;base64,${Buffer.from(output).toString('base64')}#${Math.random()}`)).default
}

function unauthorized(config) {
  return Promise.reject(new axios.AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, { status: 401, data: {}, config, headers: {} }))
}

test('concurrent expired requests share one refresh and retry with fresh access', async () => {
  auth.setAuthToken('expired'); auth.setRefreshToken('refresh')
  const client = await createClient()
  const originalPost = axios.post
  let refreshes = 0
  axios.post = async () => { refreshes++; await new Promise(resolve => setTimeout(resolve, 15)); return { data: { access: 'fresh' } } }
  client.defaults.adapter = config => config.headers.Authorization === 'Bearer fresh'
    ? Promise.resolve({ status: 200, data: config.url, headers: {}, config }) : unauthorized(config)
  try {
    await Promise.all([client.get('/orders/'), client.get('/auth/profile/'), client.get('/auth/addresses/')])
    assert.equal(refreshes, 1)
  } finally { axios.post = originalPost; auth.removeAuthToken() }
})

test('OTP failures never trigger token refresh', async () => {
  auth.setAuthToken('expired'); auth.setRefreshToken('refresh')
  const client = await createClient()
  const originalPost = axios.post
  let refreshes = 0
  axios.post = async () => { refreshes++; return { data: { access: 'fresh' } } }
  client.defaults.adapter = unauthorized
  try {
    await assert.rejects(client.post('/auth/verify-otp/', {}))
    assert.equal(refreshes, 0)
    assert.equal(auth.getRefreshToken(), 'refresh')
  } finally { axios.post = originalPost; auth.removeAuthToken() }
})

test('logout during refresh prevents an old session from being restored or retried', async () => {
  auth.setAuthToken('expired'); auth.setRefreshToken('refresh')
  const client = await createClient()
  const originalPost = axios.post
  let release
  axios.post = () => new Promise(resolve => { release = resolve })
  client.defaults.adapter = config => config.headers.Authorization === 'Bearer fresh'
    ? Promise.resolve({ status: 200, data: {}, headers: {}, config }) : unauthorized(config)
  try {
    const request = client.get('/orders/')
    while (!release) await new Promise(resolve => setTimeout(resolve, 1))
    auth.removeAuthToken()
    release({ data: { access: 'fresh' } })
    await assert.rejects(request)
    assert.equal(auth.getAuthToken(), null)
  } finally { axios.post = originalPost; auth.removeAuthToken() }
})

test('invalid refresh clears tokens and notifies session subscribers', async () => {
  assert.equal(typeof auth.subscribeSessionChanges, 'function')
  auth.setAuthToken('expired'); auth.setRefreshToken('refresh')
  let changes = 0
  const unsubscribe = auth.subscribeSessionChanges(() => changes++)
  const client = await createClient()
  const originalPost = axios.post
  axios.post = async () => { throw new axios.AxiosError('Invalid refresh', 'ERR_BAD_REQUEST', {}, null, { status: 401 }) }
  client.defaults.adapter = unauthorized
  try {
    await assert.rejects(client.get('/orders/'))
    assert.equal(auth.getAuthToken(), null)
    assert.equal(auth.getRefreshToken(), null)
    assert.equal(changes, 1)
  } finally { unsubscribe(); axios.post = originalPost; auth.removeAuthToken() }
})

test('an old account request cannot refresh or log out the next account', async () => {
  auth.setAuthToken('old-access'); auth.setRefreshToken('old-refresh')
  const client = await createClient()
  const originalPost = axios.post
  let rejectRequest
  let refreshes = 0
  axios.post = async () => { refreshes++; return { data: { access: 'fresh' } } }
  client.defaults.adapter = config => new Promise((_resolve, reject) => { rejectRequest = () => reject(new axios.AxiosError('Unauthorized', '', config, null, { status: 401 })) })
  try {
    const request = client.get('/orders/')
    while (!rejectRequest) await new Promise(resolve => setTimeout(resolve, 1))
    auth.setAuthToken('new-access'); auth.setRefreshToken('new-refresh')
    rejectRequest()
    await assert.rejects(request)
    assert.equal(auth.getAuthToken(), 'new-access')
    assert.equal(refreshes, 0)
  } finally { axios.post = originalPost; auth.removeAuthToken() }
})

test('network failure during refresh preserves the session for a later retry', async () => {
  auth.setAuthToken('expired'); auth.setRefreshToken('refresh')
  const client = await createClient()
  const originalPost = axios.post
  axios.post = async () => { throw new axios.AxiosError('Network Error', 'ERR_NETWORK') }
  client.defaults.adapter = unauthorized
  try {
    await assert.rejects(client.get('/orders/'))
    assert.equal(auth.getRefreshToken(), 'refresh')
  } finally { axios.post = originalPost; auth.removeAuthToken() }
})

test('logout can explicitly authorize blacklisting after local tokens were removed', async () => {
  auth.removeAuthToken()
  const client = await createClient()
  client.defaults.adapter = config => Promise.resolve({ status: 200, data: config.headers.Authorization, headers: {}, config })
  const response = await client.post('/auth/logout/', { refresh: 'previous-refresh' }, { headers: { Authorization: 'Bearer previous-access' } })
  assert.equal(response.data, 'Bearer previous-access')
})

test('rotated refresh tokens keep delayed requests in the same session', async () => {
  auth.setAuthToken('expired'); auth.setRefreshToken('refresh')
  const client = await createClient()
  const originalPost = axios.post
  let refreshes = 0
  axios.post = async () => { refreshes++; return { data: { access: 'fresh', refresh: 'rotated' } } }
  client.defaults.adapter = async config => {
    if (config.headers.Authorization === 'Bearer fresh') return { status: 200, data: config.url, headers: {}, config }
    if (config.url === '/slow/') await new Promise(resolve => setTimeout(resolve, 20))
    return unauthorized(config)
  }
  try {
    await Promise.all([client.get('/orders/'), client.get('/slow/')])
    assert.equal(refreshes, 1)
    assert.equal(auth.getRefreshToken(), 'rotated')
  } finally { axios.post = originalPost; auth.removeAuthToken() }
})

test('successful private responses from the previous account are discarded', async () => {
  auth.setAuthToken('old-access'); auth.setRefreshToken('old-refresh')
  const client = await createClient()
  let finish
  client.defaults.adapter = config => new Promise(resolve => { finish = () => resolve({ status: 200, data: { id: 1, mobile: 'old-account' }, headers: {}, config }) })
  const request = client.get('/auth/profile/')
  while (!finish) await new Promise(resolve => setTimeout(resolve, 1))
  auth.setAuthToken('new-access'); auth.setRefreshToken('new-refresh')
  finish()
  try { await assert.rejects(request, /Session changed/) }
  finally { auth.removeAuthToken() }
})
