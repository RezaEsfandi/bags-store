'use client'

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { fetchCatalog, type CatalogData } from '@/lib/lila/catalog-api'
import { useLilaStore } from '@/store/lila-store'
import { useAuthStore } from '@/store/authStore'
import { getAuthToken, getSessionRevision, subscribeSessionChanges } from '@/lib/api/auth'
import apiClient from '@/lib/api/client'
import { useHydrated } from '@/lib/use-hydrated'
import type { CatalogColor } from '@/lib/lila/types'

const CatalogContext = createContext<CatalogData & { colors: CatalogColor[]; status: 'loading' | 'ready' | 'error'; refresh: () => void }>({ products: [], categories: [], colors: [], status: 'loading', refresh: () => {} })
const publicQueries = new Set(['lila-catalog', 'published-storefront-content', 'store-config'])
const privateQuery = (query: { queryKey: readonly unknown[] }) => !publicQueries.has(String(query.queryKey[0]))

export function observeCatalogSession(client: QueryClient, store: Pick<typeof useLilaStore, 'getState'>): () => void {
  return subscribeSessionChanges(() => {
    void client.cancelQueries({ predicate: privateQuery })
    client.removeQueries({ predicate: privateQuery })
    if (store.getState().accountId !== null) store.getState().disconnectAccount()
  })
}

export async function hydrateCatalogStore(store: typeof useLilaStore, readCatalog: () => CatalogData | undefined): Promise<void> {
  // Every persisted store update writes storage. Rehydrate before even setting the catalog.
  if (!store.persist.hasHydrated()) await store.persist.rehydrate()
  const catalog = readCatalog()
  if (catalog && !catalog.error) store.getState().setCatalog(catalog.products)
}

export function CatalogProvider({ initialCatalog, children }: { initialCatalog: CatalogData; children: ReactNode }) {
  const client = useQueryClient()
  const [hydrated, setHydrated] = useState(false)
  const identity = useRef<string | null | undefined>(undefined)
  const latestCatalog = useRef<CatalogData | undefined>(undefined)
  const initialization = useRef<Promise<void> | null>(null)
  const user = useAuthStore(state => state.user)
  const authenticated = useAuthStore(state => state.isAuthenticated)
  const query = useQuery({ queryKey: ['lila-catalog'], queryFn: fetchCatalog, initialData: initialCatalog.error ? undefined : initialCatalog, staleTime: 10000, retry: 1, refetchOnWindowFocus: true })
  const data = query.data || initialCatalog

  useEffect(() => observeCatalogSession(client, useLilaStore), [client])

  useEffect(() => {
    latestCatalog.current = query.isSuccess && !data.error ? data : undefined
  }, [data, query.isSuccess])

  useEffect(() => {
    let active = true
    initialization.current ||= hydrateCatalogStore(useLilaStore, () => latestCatalog.current)
    void initialization.current.then(() => { if (active) setHydrated(true) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (hydrated && query.isSuccess && !data.error) useLilaStore.getState().setCatalog(data.products)
  }, [hydrated, query.isSuccess, data.products, data.error])

  useEffect(() => {
    if (!hydrated) return
    const token = getAuthToken()
    // Reading credentials can discover another tab's login during this effect.
    const currentAuth = useAuthStore.getState()
    const next = currentAuth.isAuthenticated && token && currentAuth.user ? Number(currentAuth.user.id) : null
    const key = next === null ? null : `${next}:${getSessionRevision()}`
    if (identity.current !== key) {
      // Session cleanup must run even while a catalog request is failing.
      if (identity.current !== undefined) {
        void client.cancelQueries({ predicate: privateQuery })
        client.removeQueries({ predicate: privateQuery })
      }
      if (useLilaStore.getState().accountId !== null && ((identity.current !== undefined && identity.current !== null) || useLilaStore.getState().accountId !== next)) useLilaStore.getState().disconnectAccount()
      identity.current = key
    }
    const state = useLilaStore.getState()
    if (next !== null && query.isSuccess && !data.error && state.catalogLoaded && state.accountId !== next && !state.syncing) void state.syncAccount(next)
  }, [hydrated, authenticated, user, query.isSuccess, data.error, client])

  const colors = Array.from(new Map(data.products.flatMap(product => product.colors.map(color => [color.filterId || color.id, { id: color.filterId || color.id, name: color.name, hex: color.hex, surface: '#F7F1F8' }] as const))).values())
  const status = query.isPending && !query.data ? 'loading' : query.isError || data.error ? 'error' : 'ready'
  return <CatalogContext.Provider value={{ ...data, colors, status, refresh: () => { void query.refetch() } }}>{children}</CatalogContext.Provider>
}

export function useCatalog() { return useContext(CatalogContext) }
export function CatalogStatus() {
  const { status, refresh } = useCatalog()
  if (status === 'ready') return null
  return <div className="container-lila catalog-notice" role="status">{status === 'loading' ? 'در حال دریافت محصولات…' : <>دریافت محصولات انجام نشد؛ دوباره تلاش کنید.<button className="lila-button button-outline button-sm" onClick={refresh}>تلاش دوباره</button></>}</div>
}
export function useStoreConfig() {
  const hydrated = useHydrated()
  const query = useQuery({ queryKey: ['store-config'], queryFn: async () => (await apiClient.get('/auth/store-config/')).data, staleTime: 60000, retry: false })
  // A cached browser configuration may predate the current server render.
  return { ...query, data: hydrated ? query.data : undefined }
}
