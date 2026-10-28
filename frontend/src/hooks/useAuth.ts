'use client'

import { useState, useCallback, useRef } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/store/authStore'
import { authAPI } from '@/lib/api/endpoints'
import { authErrorMessage, authRetryDelay, getAuthToken, getRefreshToken } from '@/lib/api/auth'
import { toast } from 'react-hot-toast'

export function useAuth() {
  const { login, logout: storeLogout, isAuthenticated, user } = useAuthStore()
  const queryClient = useQueryClient()
  const [isLoading, setIsLoading] = useState(false)
  const [developmentCode, setDevelopmentCode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [retryAt, setRetryAt] = useState(0)
  const busy = useRef(false)

  const sendOTP = useCallback(async (mobile: string) => {
    if (busy.current || Date.now() < retryAt) return false
    busy.current = true; setIsLoading(true); setDevelopmentCode(null); setError(null)
    try {
      const response = await authAPI.sendOTP(mobile)
      setDevelopmentCode(typeof response.data.development_code === 'string' ? response.data.development_code : null)
      setRetryAt(Date.now() + Math.max(1, Number(response.data.resend_after || response.data.expires_in) || 120) * 1000)
      toast.success('کد تأیید ارسال شد')
      return true
    } catch (failure) {
      const message = authErrorMessage(failure, 'ارسال کد تأیید انجام نشد. دوباره تلاش کنید.')
      setError(message); setRetryAt(Date.now() + authRetryDelay(failure) * 1000); toast.error(message)
      return false
    } finally { busy.current = false; setIsLoading(false) }
  }, [retryAt])

  const verifyOTP = useCallback(async (mobile: string, code: string) => {
    if (busy.current) return false
    busy.current = true; setIsLoading(true); setError(null)
    try {
      const { data } = await authAPI.verifyOTP(mobile, code)
      if (!data.access || !data.refresh || !data.user?.id) throw new Error('Invalid login response')
      await queryClient.cancelQueries()
      queryClient.clear()
      login(data.access, data.refresh, data.user)
      setDevelopmentCode(null)
      toast.success(data.is_new_user ? 'به لیلا خوش آمدید' : 'خوش آمدید')
      return true
    } catch (failure) {
      const message = authErrorMessage(failure, 'کد تأیید نامعتبر یا منقضی شده است.')
      setError(message)
      const delay = authRetryDelay(failure)
      if (delay) setRetryAt(Date.now() + delay * 1000)
      toast.error(message); return false
    } finally { busy.current = false; setIsLoading(false) }
  }, [login, queryClient])

  const logout = useCallback(async () => {
    const refresh = getRefreshToken()
    const access = getAuthToken()
    // Drop private state immediately, even if blacklisting fails or the connection is offline.
    storeLogout(); setDevelopmentCode(null); setError(null)
    await queryClient.cancelQueries()
    queryClient.clear()
    setIsLoading(true)
    try { if (refresh) await authAPI.logout(refresh, access) } catch { /* Local logout already completed. */ }
    finally { setIsLoading(false); toast.success('از حساب خارج شدید') }
  }, [storeLogout, queryClient])

  return { user, isAuthenticated, isLoading, developmentCode, error, retryAt, sendOTP, verifyOTP, logout }
}
