'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { useState } from 'react'
import { StorefrontContentProvider } from '@/components/store/StorefrontContentProvider'
import type { StorefrontContent } from '@/lib/storefront-content'

export function Providers({ children, initialContent }: { children: React.ReactNode; initialContent?: StorefrontContent }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000, // 1 minute
        retry: 1,
      },
    },
  }))

  return (
    <QueryClientProvider client={queryClient}>
      <StorefrontContentProvider initialContent={initialContent}>{children}</StorefrontContentProvider>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#363636',
            color: '#fff',
          },
        }}
      />
    </QueryClientProvider>
  )
}
