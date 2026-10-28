'use client'

import { useRef } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination, Autoplay } from 'swiper/modules'
import { useQuery } from '@tanstack/react-query'
import { productAPI } from '@/lib/api/endpoints'
import ProductCard from '../product/ProductCard'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

export default function BestSellers() {
  const swiperRef = useRef<any>(null)

  const { data: products, isLoading, error } = useQuery({
    queryKey: ['best-sellers'],
    queryFn: async () => {
      const response = await productAPI.bestSellers()
      return response.data
    },
  })

  if (error) {
    return (
      <div className="text-center py-8 text-red-500">
        خطا در بارگذاری پرفروش‌ترین‌ها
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
        محصولی یافت نشد
      </div>
    )
  }

  return (
    <div className="relative">
      {/* Custom Navigation Buttons */}
      <button
        onClick={() => swiperRef.current?.slidePrev()}
        className="absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white shadow-lg hover:shadow-xl p-3 rounded-full transition-all hover:scale-110 active:scale-95"
        aria-label="Previous"
      >
        <ChevronRight className="w-5 h-5" />
      </button>
      
      <button
        onClick={() => swiperRef.current?.slideNext()}
        className="absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white shadow-lg hover:shadow-xl p-3 rounded-full transition-all hover:scale-110 active:scale-95"
        aria-label="Next"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      <Swiper
        modules={[Navigation, Pagination, Autoplay]}
        onSwiper={(swiper) => {
          swiperRef.current = swiper
        }}
        spaceBetween={16}
        slidesPerView={1.5}
        autoplay={{
          delay: 3500,
          disableOnInteraction: false,
        }}
        breakpoints={{
          640: { slidesPerView: 2.5 },
          768: { slidesPerView: 3.5 },
          1024: { slidesPerView: 4.5 },
        }}
        pagination={{ clickable: true }}
        className="!pb-12"
      >
        {products.map((product: any) => (
          <SwiperSlide key={product.id}>
            <ProductCard product={product} />
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  )
}
