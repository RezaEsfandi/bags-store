'use client'

import { useQuery } from '@tanstack/react-query'
import { productAPI } from '@/lib/api/endpoints'
import ProductCard from '../product/ProductCard'

export default function FeaturedProducts() {
  const { data: products, isLoading, error } = useQuery({
    queryKey: ['featured-products'],
    queryFn: async () => {
      const response = await productAPI.featured()
      return response.data
    },
  })

  if (error) {
    console.error('Error loading featured products:', error)
    return (
      <div className="text-center py-8 text-red-500">
        خطا در بارگذاری محصولات ویژه
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-gray-200 animate-pulse rounded-lg h-96"></div>
        ))}
      </div>
    )
  }

  if (!products || products.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        محصول ویژه‌ای یافت نشد
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
      {products?.map((product: any) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  )
}
