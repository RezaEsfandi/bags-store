'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { DirectionProvider } from '@radix-ui/react-direction'
import { CatalogProvider } from '@/components/lila/CatalogProvider'
import type { CatalogData } from '@/lib/lila/catalog-api'
import { ShoppingOverlays } from '@/components/lila/ShoppingOverlays'
import { StorefrontContentProvider } from '@/components/store/StorefrontContentProvider'
import type { StorefrontContent } from '@/lib/storefront-content'

export function Providers({
  children,
  initialContent,
  initialCatalog,
}: {
  children: React.ReactNode
  initialContent?: StorefrontContent
  initialCatalog: CatalogData
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            retry: 1,
          },
        },
      }),
  )

  return (
    <QueryClientProvider client={queryClient}>
      <DirectionProvider dir="rtl">
        <MotionConfig reducedMotion="user">
          <CatalogProvider initialCatalog={initialCatalog}><StorefrontContentProvider initialContent={initialContent}>
            {children}
          </StorefrontContentProvider>
          <ShoppingOverlays />
          </CatalogProvider>
        </MotionConfig>
      </DirectionProvider>
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#674A78',
            color: '#fff',
            fontFamily: 'var(--font-vazirmatn), Tahoma, sans-serif',
            fontSize: '13px',
            borderRadius: '12px',
          },
        }}
      />
    </QueryClientProvider>
  )
}
