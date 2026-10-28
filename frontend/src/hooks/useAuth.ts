'use client'

import { useState, useCallback } from 'react'
import { useAuthStore } from '@/store/authStore'
import { useCartStore } from '@/store/cartStore'
import { authAPI, cartAPI } from '@/lib/api/endpoints'
import { findCartItemId } from '@/lib/storefront'
import { toast } from 'react-hot-toast'

/**
 * useAuth Hook
 * 
 * Provides authentication functionality with cart merging logic
 * 
 * Features:
 * - Send OTP
 * - Verify OTP and login
 * - Logout with token blacklisting
 * - Auto cart merge on login
 * - Error handling with Persian messages
 */
export function useAuth() {
  const { login, logout: storeLogout, isAuthenticated, user } = useAuthStore()
  const { items: localCartItems, setCart, clearCart: clearLocalCart } = useCartStore()
  const [isLoading, setIsLoading] = useState(false)
  const [developmentCode, setDevelopmentCode] = useState<string | null>(null)

  /**
   * Send OTP to mobile number
   */
  const sendOTP = useCallback(async (mobile: string) => {
    setIsLoading(true)
    setDevelopmentCode(null)
    try {
      const response = await authAPI.sendOTP(mobile)
      setDevelopmentCode(response.data.development_code || null)
      toast.success('کد تایید ارسال شد')
      return true
    } catch (error: any) {
      const message = error.response?.data?.mobile?.[0] || 
                     error.response?.data?.message || 
                     'خطا در ارسال کد تایید'
      toast.error(message)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [])

  /**
   * Verify OTP and login user
   * Also merges local cart with server cart
   */
  const verifyOTP = useCallback(async (mobile: string, otpCode: string) => {
    setIsLoading(true)
    try {
      const response = await authAPI.verifyOTP(mobile, otpCode)
      const { access, refresh, user: userData } = response.data

      // Save tokens and user data
      login(access, refresh, userData)

      // Cart merging logic
      {
        try {
          let serverCart = (await cartAPI.get()).data
          for (const item of localCartItems) {
            const variantId = item.variantId || item.id
            const cartResponse = await cartAPI.addItem(variantId, item.quantity)
            const cartItemId = findCartItemId(cartResponse.data, variantId)
            if (!cartItemId) throw new Error('Cart response did not include the synced item')
            serverCart = cartResponse.data
          }

          const syncedItems = (serverCart.items || []).map((item: any) => {
            const variant = item.variant
            const metadata = localCartItems.find((local) => local.variantId === Number(variant.id))
            const name = item.product_name || metadata?.productName || `کالای ذخیره‌شده ${variant.sku || ''}`.trim()
            return { ...metadata, slug: item.product_slug || metadata?.slug, id: Number(item.id), variantId: Number(variant.id), name, productName: name, price: Number(variant.price ?? metadata?.price ?? 0), quantity: Number(item.quantity), image: item.product_image || metadata?.image || '/placeholder-product.svg', size: variant.size?.name || metadata?.size, color: variant.color?.name || metadata?.color }
          })
          setCart({ items: syncedItems, total_items: syncedItems.reduce((sum: number, item: any) => sum + item.quantity, 0), total_price: syncedItems.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0) })

          if (localCartItems.length) toast.success(`سبد خرید شما (${localCartItems.length} محصول) همگام‌سازی شد`)
        } catch (cartError) {
          console.error('Cart merge error:', cartError)
          // Don't fail login if cart merge fails
          toast.error('ورود موفق - اما همگام‌سازی سبد خرید با خطا مواجه شد')
        }
      }

      toast.success(response.data.is_new_user ? 'ثبت‌نام موفقیت‌آمیز' : 'خوش آمدید')
      return true
    } catch (error: any) {
      const message = error.response?.data?.otp_code?.[0] ||
                     error.response?.data?.message ||
                     'کد تایید نامعتبر است'
      toast.error(message)
      return false
    } finally {
      setIsLoading(false)
    }
  }, [login, localCartItems, setCart])

  /**
   * Logout user and clear all data
   */
  const logout = useCallback(async () => {
    setIsLoading(true)
    try {
      const refreshToken = localStorage.getItem('refresh_token')
      if (refreshToken) {
        await authAPI.logout(refreshToken)
      }
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      storeLogout()
      clearLocalCart()
      toast.success('خروج موفقیت‌آمیز')
      setIsLoading(false)
    }
  }, [storeLogout, clearLocalCart])

  return {
    // State
    user,
    isAuthenticated,
    isLoading,
    developmentCode,

    // Actions
    sendOTP,
    verifyOTP,
    logout,
  }
}
