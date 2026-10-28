'use client'

import { useRef } from 'react'
import { Swiper, SwiperSlide } from 'swiper/react'
import { Navigation, Pagination, Autoplay } from 'swiper/modules'
import { useQuery } from '@tanstack/react-query'
import { productAPI } from '@/lib/api/endpoints'
import { ChevronLeft, ChevronRight, Heart } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import 'swiper/css'
import 'swiper/css/navigation'
import 'swiper/css/pagination'

export default function FeaturedProductsSlider() {
  const swiperRef = useRef<any>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['featured-products'],
    queryFn: async () => {
      const response = await productAPI.list({ is_featured: true, limit: 12 })
      return response.data
    },
  })

  const products = data?.results || data || []

  // Skeleton loader
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-gray-200 rounded-xl overflow-hidden animate-pulse">
            <div className="aspect-square bg-gray-300" />
            <div className="p-4 space-y-2">
              <div className="h-4 bg-gray-300 rounded" />
              <div className="h-4 bg-gray-300 rounded w-2/3" />
              <div className="h-6 bg-gray-300 rounded w-1/2" />
            </div>
          </div>
        ))}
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
          delay: 3000,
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
            <div className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-xl transition-shadow h-full flex flex-col">
              {/* Image Container */}
              <div className="relative aspect-square overflow-hidden bg-gray-100 flex-shrink-0">
                <Link href={`/products/${product.slug || product.id}`}>
                  <Image
                    src={product.images?.[0]?.image || product.primary_image?.image || '/placeholder-product.svg'}
                    alt={product.name}
                    fill
                    sizes="(max-width: 768px) 70vw, 25vw"
                    className="object-cover"
                  />
                </Link>

                {/* Badges */}
                {product.is_new && (
                  <div className="absolute top-3 left-3 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                    جدید
                  </div>
                )}
                {product.discount > 0 && (
                  <div className="absolute top-3 right-3 bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                    {product.discount}٪ تخفیف
                  </div>
                )}
              </div>

              {/* Product Info */}
              <div className="p-4 flex flex-col flex-grow">
                <Link href={`/products/${product.slug || product.id}`}>
                  <h3 className="font-semibold text-gray-900 mb-1 line-clamp-2 hover:text-primary-500 transition">
                    {product.name}
                  </h3>
                </Link>
                
                {product.brand && (
                  <p className="text-sm text-gray-500 mb-2">
                    {typeof product.brand === 'string' ? product.brand : product.brand?.name || product.brand_name}
                  </p>
                )}

                <div className="flex items-center gap-2 mt-auto">
                  {product.discount > 0 ? (
                    <>
                      <span className="text-lg font-bold text-gray-900">
                        {(product.discounted_price || product.price)?.toLocaleString('fa-IR')} تومان
                      </span>
                      <span className="text-sm text-gray-400 line-through">
                        {product.price?.toLocaleString('fa-IR')}
                      </span>
                    </>
                  ) : (
                    <span className="text-lg font-bold text-gray-900">
                      {(product.price || product.min_price)?.toLocaleString('fa-IR')} تومان
                    </span>
                  )}
                </div>
              </div>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>
    </div>
  )
}
