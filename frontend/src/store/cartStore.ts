import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface CartItem {
  id: number
  variantId: number
  slug?: string
  productName: string
  name: string
  price: number
  quantity: number
  image: string
  size?: string
  color?: string
  variant?: {
    size?: string
    color?: string
  }
}

interface CartState {
  items: CartItem[]
  totalItems: number
  totalPrice: number
  addItem: (item: CartItem) => void
  removeItem: (id: number) => void
  updateQuantity: (id: number, quantity: number) => void
  setCart: (cart: any) => void
  clearCart: () => void
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      totalItems: 0,
      totalPrice: 0,
      
      addItem: (item) => {
        const items = get().items
        const existingItem = items.find(i => i.id === item.id)
        
        if (existingItem) {
          // Update quantity if item exists
          const updatedItems = items.map(i =>
            i.id === item.id
              ? { ...i, quantity: i.quantity + item.quantity }
              : i
          )
          const totalItems = updatedItems.reduce((sum, i) => sum + i.quantity, 0)
          const totalPrice = updatedItems.reduce((sum, i) => sum + (i.price * i.quantity), 0)
          
          set({ items: updatedItems, totalItems, totalPrice })
        } else {
          // Add new item
          const updatedItems = [...items, item]
          const totalItems = updatedItems.reduce((sum, i) => sum + i.quantity, 0)
          const totalPrice = updatedItems.reduce((sum, i) => sum + (i.price * i.quantity), 0)
          
          set({ items: updatedItems, totalItems, totalPrice })
        }
      },
      
      removeItem: (id) => {
        const items = get().items.filter(i => i.id !== id)
        const totalItems = items.reduce((sum, i) => sum + i.quantity, 0)
        const totalPrice = items.reduce((sum, i) => sum + (i.price * i.quantity), 0)
        
        set({ items, totalItems, totalPrice })
      },
      
      updateQuantity: (id, quantity) => {
        if (quantity <= 0) {
          get().removeItem(id)
          return
        }
        
        const items = get().items.map(i =>
          i.id === id ? { ...i, quantity } : i
        )
        const totalItems = items.reduce((sum, i) => sum + i.quantity, 0)
        const totalPrice = items.reduce((sum, i) => sum + (i.price * i.quantity), 0)
        
        set({ items, totalItems, totalPrice })
      },
      
      setCart: (cart) => {
        set({
          items: cart.items || [],
          totalItems: cart.total_items || 0,
          totalPrice: cart.total_price || 0,
        })
      },
      
      clearCart: () => {
        set({
          items: [],
          totalItems: 0,
          totalPrice: 0,
        })
      },
    }),
    {
      name: 'cart-storage',
    }
  )
)
