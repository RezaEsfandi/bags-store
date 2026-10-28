'use client'

import { create } from 'zustand'
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware'
import apiClient from '@/lib/api/client'
import { getAuthToken, getSessionRevision } from '@/lib/api/auth'
import { addCartItem, updateCartItem, sanitizeCart } from '@/lib/lila/commerce'
import { mapServerCart, type ServerCart } from '@/lib/lila/api-catalog'
import type { CartItem, Product } from '@/lib/lila/types'

export function shoppingError(error: unknown): string {
  const data = (error as { response?: { data?: unknown } })?.response?.data
  if (data && typeof data === 'object') {
    const row = data as Record<string, unknown>
    const value = row.error || row.detail || row.message || Object.values(row).find(v => typeof v === 'string' || Array.isArray(v))
    const text = Array.isArray(value) ? String(value[0]) : typeof value === 'string' ? value : ''
    if (text) {
      if (/stock|موجودی/i.test(text)) return 'موجودی این گزینه تغییر کرده است؛ تعداد یا رنگ دیگری را انتخاب کنید.'
      if (/token|authentication|credentials/i.test(text)) return 'نشست ورود پایان یافته؛ دوباره وارد حساب شوید.'
      return text
    }
  }
  return error instanceof ShoppingSessionError ? error.message : 'ارتباط با فروشگاه برقرار نشد. دوباره تلاش کنید.'
}

export type ShoppingState = {
  products: Product[]; catalogLoaded: boolean; cart: CartItem[]; wishlist: string[]; accountId: number | null; syncing: boolean; error: string | null
  pendingGuestMigrations: GuestMigration[]
  cartOpen: boolean; searchOpen: boolean; quickView: string | null
  setCatalog: (products: Product[]) => void
  add: (product: Product, colorId: string, quantity?: number) => Promise<boolean>
  update: (productId: string, colorId: string, quantity: number) => Promise<boolean>
  toggleWish: (id: string) => Promise<boolean>
  syncAccount: (userId: number) => Promise<void>; refreshCart: () => Promise<void>; disconnectAccount: () => void
  clearCart: () => void; setCartOpen: (open: boolean) => void; setSearchOpen: (open: boolean) => void; setQuickView: (slug: string | null) => void
}

type ShoppingDependencies = {
  client?: Pick<typeof apiClient, 'get' | 'post' | 'patch' | 'delete'>
  storage?: StateStorage
  getToken?: () => string | null
  getSessionRevision?: () => number
}
type Session = { epoch: number; revision: number; userId: number }
type GuestMigration = { accountId: number; cart: CartItem[]; wishlist: string[] }
type WishRow = { id: number; product: { id: number } }
class ShoppingSessionError extends Error {}

// Until the first successful catalog response, validate shape without discarding unknown products.
function guestCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return []
  const rows: CartItem[] = []
  for (const row of value.slice(0, 1000)) {
    if (!row || typeof row.productId !== 'string' || !row.productId || typeof row.colorId !== 'string' || !row.colorId || !Number.isSafeInteger(row.quantity) || row.quantity < 1 || row.serverItemId || row.unavailable) continue
    if (rows.some(item => item.productId === row.productId && item.colorId === row.colorId)) continue
    rows.push({ productId: row.productId, colorId: row.colorId, quantity: row.quantity })
  }
  return rows
}
function guestWishlist(value: unknown): string[] {
  return Array.isArray(value) ? Array.from(new Set(value.filter((id): id is string => typeof id === 'string' && !!id))).slice(0, 1000) : []
}
function guestMigrations(value: unknown): GuestMigration[] {
  if (!Array.isArray(value)) return []
  const migrations: GuestMigration[] = []
  for (const row of value) {
    if (!row || !Number.isSafeInteger(row.accountId) || row.accountId < 1 || migrations.some(item => item.accountId === row.accountId)) continue
    migrations.push({ accountId: row.accountId, cart: guestCart(row.cart), wishlist: guestWishlist(row.wishlist) })
  }
  return migrations
}

export function createLilaStore(dependencies: ShoppingDependencies = {}) {
  const client = dependencies.client || apiClient
  const token = dependencies.getToken || getAuthToken
  const revision = dependencies.getSessionRevision || getSessionRevision
  let epoch = 0, pending = 0, activeRevision: number | null = null, accountReady = false
  let queue: Promise<unknown> = Promise.resolve()
  let synchronization: Promise<void> | null = null

  return create<ShoppingState>()(persist((set, get) => {
    const current = (session: Session) => session.epoch === epoch && session.revision === revision() && session.userId === get().accountId && !!token()
    const requireCurrent = (session: Session) => { if (!current(session)) throw new ShoppingSessionError('نشست حساب تغییر کرده است.') }
    const request = async <T,>(session: Session, action: () => Promise<T>): Promise<T> => {
      requireCurrent(session)
      const result = await action()
      requireCurrent(session)
      return result
    }
    const applyCart = (payload: ServerCart) => {
      const updates = new Map((payload.items || []).map(item => [item.variant.id, item.variant]))
      const products = get().products.map(product => ({ ...product, colors: product.colors.map(color => {
        const variant = color.variantId ? updates.get(color.variantId) : undefined
        return variant ? { ...color, price: Number(variant.price), stock: Math.max(0, Number(variant.available_stock ?? variant.stock ?? color.stock)) } : color
      }) }))
      set({ products, cart: mapServerCart(payload, products) })
    }
    const capture = (): Session | null => get().accountId !== null && activeRevision === revision() && token()
      ? { epoch, revision: revision(), userId: get().accountId! } : null
    const resetWork = () => {
      epoch++; pending = 0; queue = Promise.resolve(); synchronization = null; accountReady = false; activeRevision = null
    }
    const enqueue = (session: Session, operation: () => Promise<void>): Promise<boolean> => {
      // Count queued work immediately, including the gap between consecutive requests.
      pending++; set({ syncing: true })
      const work = queue.catch(() => undefined).then(async () => {
        try {
          if (!current(session)) return false
          set({ error: null })
          await operation()
          return current(session)
        } catch (error) {
          if (current(session)) set({ error: shoppingError(error) })
          return false
        } finally {
          if (session.epoch === epoch) { pending--; set({ syncing: pending > 0 }) }
        }
      })
      queue = work
      return work
    }
    const wishRows = async (session: Session): Promise<WishRow[]> => {
      const rows: WishRow[] = []
      for (let page = 1; page <= 100; page++) {
        const { data } = await request(session, () => client.get('/wishlist/', { params: { page, page_size: 100 } }))
        const values = Array.isArray(data) ? data : data.results
        if (!Array.isArray(values)) throw new Error('Invalid wishlist response')
        rows.push(...values)
        if (!data.next) return rows
      }
      throw new Error('Wishlist pagination limit exceeded')
    }
    const ready = (session: Session) => {
      requireCurrent(session)
      if (!accountReady) throw new ShoppingSessionError('ابتدا همگام‌سازی حساب را کامل کنید.')
    }

    return {
      products: [], catalogLoaded: false, cart: [], wishlist: [], pendingGuestMigrations: [], accountId: null, syncing: false, error: null, cartOpen: false, searchOpen: false, quickView: null,
      setCatalog: products => set(state => ({
        products, catalogLoaded: true,
        ...(state.accountId === null ? { cart: sanitizeCart(state.cart, products), wishlist: state.wishlist.filter(id => products.some(product => product.id === id)) } : {}),
      })),
      add: async (product, colorId, quantity = 1) => {
        const selected = get().products.find(row => row.id === product.id), color = selected?.colors.find(row => row.id === colorId)
        if (!selected || !color || color.stock < 1 || !Number.isInteger(quantity) || quantity < 1) { set({ error: 'گزینهٔ انتخاب‌شده قابل خرید نیست.' }); return false }
        if (!token() && get().accountId === null) {
          const before = get().cart, next = addCartItem(before, selected, colorId, quantity)
          if (JSON.stringify(before) === JSON.stringify(next)) { set({ error: 'موجودی قابل خرید این گزینه در سبد شماست.' }); return false }
          set({ cart: next, error: null }); return true
        }
        const session = capture()
        if (!session || !color.variantId) { set({ error: 'ابتدا همگام‌سازی حساب را کامل کنید.' }); return false }
        return enqueue(session, async () => {
          ready(session)
          const { data } = await request(session, () => client.post('/cart/', { variant_id: color.variantId, quantity }))
          applyCart(data)
        })
      },
      update: async (productId, colorId, quantity) => {
        if (!Number.isInteger(quantity) || quantity < 0) return false
        if (!token() && get().accountId === null) {
          if (!get().cart.some(row => row.productId === productId && row.colorId === colorId)) return false
          set(state => ({ cart: updateCartItem(state.cart, productId, colorId, quantity, state.products), error: null })); return true
        }
        const session = capture()
        if (!session) { set({ error: 'سبد هنوز با حساب همگام نشده است.' }); return false }
        return enqueue(session, async () => {
          ready(session)
          // Resolve the row when this operation runs: an earlier queued update may replace its server ID.
          const row = get().cart.find(item => item.productId === productId && item.colorId === colorId)
          if (!row?.serverItemId) throw new ShoppingSessionError('این گزینه دیگر در سبد نیست. سبد را به‌روزرسانی کنید.')
          const { data } = await request(session, () => quantity === 0
            ? client.delete('/cart/remove_item/', { params: { item_id: row.serverItemId } })
            : client.patch('/cart/update_item/', { item_id: row.serverItemId, quantity }))
          applyCart(data)
        })
      },
      toggleWish: async id => {
        const product = get().products.find(row => row.id === id)
        if (!product) return false
        if (!token() && get().accountId === null) {
          set(state => ({ wishlist: state.wishlist.includes(id) ? state.wishlist.filter(value => value !== id) : [...state.wishlist, id], error: null })); return true
        }
        const session = capture()
        if (!session || !product.backendId) { set({ error: 'ابتدا همگام‌سازی حساب را کامل کنید.' }); return false }
        return enqueue(session, async () => {
          ready(session)
          const rows = await wishRows(session), existing = rows.find(row => row.product.id === product.backendId)
          await request(session, () => existing ? client.delete(`/wishlist/${existing.id}/`) : client.post('/wishlist/', { product_id: product.backendId }))
          const next = await wishRows(session)
          set({ wishlist: next.map(row => String(row.product.id)) })
        })
      },
      syncAccount: userId => {
        if (!token() || !get().catalogLoaded || !Number.isSafeInteger(userId) || userId < 1) return Promise.resolve()
        const sameSession = get().accountId === userId && activeRevision === revision()
        if (sameSession && synchronization) return synchronization
        if (!sameSession) {
          const guest = get().accountId === null ? { cart: guestCart(get().cart), wishlist: guestWishlist(get().wishlist) } : null
          let migrations = get().pendingGuestMigrations
          if (guest && (guest.cart.length || guest.wishlist.length)) {
            const previous = migrations.find(row => row.accountId === userId)
            const cart = [...(previous?.cart || [])]
            for (const row of guest.cart) {
              const index = cart.findIndex(item => item.productId === row.productId && item.colorId === row.colorId)
              if (index < 0) cart.push(row)
              else cart[index] = { ...row, quantity: Math.max(cart[index].quantity, row.quantity) }
            }
            migrations = [...migrations.filter(row => row.accountId !== userId), { accountId: userId, cart, wishlist: guestWishlist([...(previous?.wishlist || []), ...guest.wishlist]) }]
          }
          resetWork(); activeRevision = revision()
          // Claim these selections for this account before any asynchronous request or persistence write.
          set({ accountId: userId, cart: guest?.cart || [], wishlist: guest?.wishlist || [], pendingGuestMigrations: migrations, syncing: false, error: null })
        }
        const session = capture()!
        const task = enqueue(session, async () => {
          const selected = get().pendingGuestMigrations.find(row => row.accountId === userId)
          const items = sanitizeCart(selected?.cart || [], get().products).flatMap(row => {
            const variantId = get().products.find(product => product.id === row.productId)?.colors.find(color => color.id === row.colorId)?.variantId
            return variantId ? [{ variant_id: variantId, quantity: row.quantity }] : []
          })
          const { data } = await request(session, () => items.length ? client.post('/cart/merge/', { items }) : client.get('/cart/'))
          for (const id of selected?.wishlist || []) {
            const product = get().products.find(row => row.id === id)
            if (product?.backendId) await request(session, () => client.post('/wishlist/', { product_id: product.backendId }))
          }
          const rows = await wishRows(session)
          applyCart(data)
          accountReady = true
          set(state => ({ pendingGuestMigrations: state.pendingGuestMigrations.filter(row => row.accountId !== userId), wishlist: rows.map(row => String(row.product.id)), error: data.merge_warnings?.length ? 'بعضی گزینه‌ها با موجودی فعلی هماهنگ شدند. سبد را بررسی کنید.' : null }))
        }).then(() => undefined)
        synchronization = task
        void task.finally(() => { if (session.epoch === epoch && synchronization === task) synchronization = null })
        return task
      },
      refreshCart: async () => {
        const session = capture()
        if (!session) return
        const success = await enqueue(session, async () => {
          ready(session)
          const { data } = await request(session, () => client.get('/cart/'))
          applyCart(data)
        })
        if (!success) throw new ShoppingSessionError(get().error || 'سبد خرید به‌روزرسانی نشد.')
      },
      disconnectAccount: () => {
        resetWork()
        set({ accountId: null, cart: [], wishlist: [], syncing: false, error: null, cartOpen: false, quickView: null })
      },
      clearCart: () => { if (get().accountId === null && !token()) set({ cart: [] }) },
      setCartOpen: cartOpen => set({ cartOpen }), setSearchOpen: searchOpen => set({ searchOpen }), setQuickView: quickView => set({ quickView }),
    }
  }, {
    name: 'lila-commerce-v2', version: 2,
    storage: createJSONStorage(() => dependencies.storage || localStorage), skipHydration: true,
    partialize: state => ({
      cart: state.accountId !== null ? [] : guestCart(state.cart),
      wishlist: state.accountId !== null ? [] : guestWishlist(state.wishlist),
      // Only the original guest selections are durable; server account data stays private.
      pendingGuestMigrations: guestMigrations(state.pendingGuestMigrations),
    }),
    merge: (persisted, current) => {
      if (current.accountId !== null) return current
      const saved = persisted as Partial<ShoppingState> | null
      const cart = guestCart(saved?.cart), wishlist = guestWishlist(saved?.wishlist)
      return { ...current, pendingGuestMigrations: guestMigrations(saved?.pendingGuestMigrations), cart: current.catalogLoaded ? sanitizeCart(cart, current.products) : cart, wishlist: current.catalogLoaded ? wishlist.filter(id => current.products.some(product => product.id === id)) : wishlist }
    },
  }))
}

export const useLilaStore = createLilaStore()
