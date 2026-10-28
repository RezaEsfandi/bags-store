'use client'

import { createContext, useContext } from 'react'
import { useQuery } from '@tanstack/react-query'
import apiClient from '@/lib/api/client'
import { mergeStorefrontContent, storefrontDefaults, type StorefrontContent } from '@/lib/storefront-content'

const ContentContext = createContext<StorefrontContent>(storefrontDefaults)

export function StorefrontContentProvider({ children, initialContent }: { children: React.ReactNode; initialContent?: StorefrontContent }) {
  const { data } = useQuery({
    queryKey: ['published-storefront-content'],
    queryFn: async () => mergeStorefrontContent((await apiClient.get('/auth/storefront/')).data),
    initialData: initialContent || storefrontDefaults,
    initialDataUpdatedAt: 0,
    staleTime: 0,
    retry: false,
    enabled: true,
    refetchOnWindowFocus: true,
  })
  return <ContentContext.Provider value={data}>{children}</ContentContext.Provider>
}

export function useStorefrontContent() { return useContext(ContentContext) }
