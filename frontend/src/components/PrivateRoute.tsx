'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'

interface PrivateRouteProps {
  children: React.ReactNode
  redirectTo?: string
}

/**
 * PrivateRoute Component
 * 
 * Protects routes that require authentication.
 * Redirects unauthenticated users to login page.
 * 
 * Usage:
 * ```tsx
 * <PrivateRoute>
 *   <YourProtectedComponent />
 * </PrivateRoute>
 * ```
 */
export default function PrivateRoute({ 
  children, 
  redirectTo = '/auth/login' 
}: PrivateRouteProps) {
  const router = useRouter()
  const { isAuthenticated } = useAuthStore()

  useEffect(() => {
    if (!isAuthenticated) {
      // Store current path for redirect after login
      const currentPath = window.location.pathname
      router.push(`${redirectTo}?redirect=${encodeURIComponent(currentPath)}`)
    }
  }, [isAuthenticated, router, redirectTo])

  // Show loading state while checking authentication
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    )
  }

  return <>{children}</>
}
