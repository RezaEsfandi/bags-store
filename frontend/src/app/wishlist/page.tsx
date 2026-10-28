'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Heart, LogIn } from 'lucide-react'
import ProductCardAdvanced, { type StoreProduct } from '@/components/product/ProductCardAdvanced'
import { Breadcrumbs, EmptyState, LoadingSkeleton, PageHeroBanner } from '@/components/store/StorePrimitives'
import { wishlistAPI } from '@/lib/api/endpoints'
import { STORE_ASSETS } from '@/lib/storefront'
import { useAuthStore } from '@/store/authStore'

type WishlistItem = { id: number; product: StoreProduct }

export default function WishlistPage() {
  const [mounted, setMounted] = useState(false)
  const { isAuthenticated } = useAuthStore()
  const queryClient = useQueryClient()

  useEffect(() => setMounted(true), [])

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['wishlist'],
    queryFn: async () => (await wishlistAPI.list()).data,
    enabled: mounted && isAuthenticated,
  })

  const items: WishlistItem[] = data?.results || data || []

  return (
    <div className="pb-12">
      <div className="mx-auto max-w-[1380px] px-4 pt-5 lg:px-8">
        <Breadcrumbs items={[{ label: 'علاقه‌مندی‌ها' }]} className="mb-4" />
        <PageHeroBanner image={STORE_ASSETS.girls} eyebrow="انتخاب‌های نگه‌داشته‌شده برای بعد" title="علاقه‌مندی‌های شما" description="لباس‌هایی که دوست‌شان داشتید، اینجا کنار هم می‌مانند تا انتخاب دوباره آسان باشد." className="min-h-44" />

        <div className="mt-8">
          {!mounted ? (
            <LoadingSkeleton count={4} />
          ) : !isAuthenticated ? (
            <EmptyState icon={<LogIn className="h-6 w-6" />} title="برای دیدن علاقه‌مندی‌ها وارد شوید" description="بعد از ورود، انتخاب‌های شما در همه دستگاه‌ها در دسترس می‌ماند." action={<Link href="/auth/login?redirect=/wishlist" className="inline-flex rounded-xl bg-primary-600 px-5 py-3 text-sm font-bold text-white">ورود به حساب</Link>} />
          ) : isLoading ? (
            <LoadingSkeleton count={4} />
          ) : error ? (
            <EmptyState title="بارگذاری علاقه‌مندی‌ها انجام نشد" description="ارتباط با فروشگاه برقرار نشد. دوباره تلاش کنید." action={<button type="button" onClick={() => refetch()} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-bold text-white">تلاش دوباره</button>} />
          ) : items.length === 0 ? (
            <EmptyState icon={<Heart className="h-6 w-6" />} title="هنوز چیزی اینجا نیست" description="با لمس قلب کنار هر محصول، انتخاب‌های دوست‌داشتنی‌تان را برای بعد نگه دارید." action={<Link href="/products" className="inline-flex rounded-xl border border-primary-400 px-5 py-2.5 text-sm font-bold text-primary-700">دیدن محصولات</Link>} />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 lg:gap-5">
              {items.map((item) => (
                <ProductCardAdvanced key={item.id} product={item.product} wishlistId={item.id} onWishlistRemoved={() => queryClient.invalidateQueries({ queryKey: ['wishlist'] })} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
