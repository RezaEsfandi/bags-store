'use client'

import { useQuery } from '@tanstack/react-query'
import { categoryAPI } from '@/lib/api/endpoints'
import Link from 'next/link'

export default function Categories() {
  const { data: categories, isLoading, error } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await categoryAPI.list()
      // Handle both array and results object format
      return Array.isArray(response.data) ? response.data : response.data.results || []
    },
  })

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-gray-200 animate-pulse rounded-lg h-32"></div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-8 text-gray-500">
        خطا در بارگذاری دسته‌بندی‌ها
      </div>
    )
  }

  if (!categories || categories.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        هیچ دسته‌بندی‌ای یافت نشد
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {categories.map((category: any) => (
        <Link
          key={category.id}
          href={`/products?category=${category.slug}`}
          className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition text-center"
        >
          <h3 className="font-semibold text-lg">{category.name}</h3>
        </Link>
      ))}
    </div>
  )
}
