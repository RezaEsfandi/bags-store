'use client'

import Image from 'next/image'
import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'

interface Hotspot {
  id: number
  x: number
  y: number
  product: {
    name: string
    price: string
    image: string
    link: string
  }
}

const lookbookData: Hotspot[] = [
  {
    id: 1,
    x: 35,
    y: 25,
    product: {
      name: 'تی‌شرت راحتی کودک',
      price: '۲۵۰,۰۰۰',
      image: 'https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=300',
      link: '/products/1'
    }
  },
  {
    id: 2,
    x: 65,
    y: 45,
    product: {
      name: 'شلوار جین کودک',
      price: '۳۸۰,۰۰۰',
      image: 'https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=300',
      link: '/products/2'
    }
  },
  {
    id: 3,
    x: 50,
    y: 70,
    product: {
      name: 'کفش ورزشی کودک',
      price: '۴۵۰,۰۰۰',
      image: 'https://images.unsplash.com/photo-1596464716127-f2a82984de30?w=300',
      link: '/products/3'
    }
  }
]

export default function LookbookSection() {
  const [activeHotspot, setActiveHotspot] = useState<number | null>(null)

  return (
    <section className="relative py-20 bg-gradient-to-b from-white to-gray-50">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            استایل روز
          </h2>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            الهام بگیرید و محصولات را مستقیماً از تصاویر کشف کنید
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="relative max-w-5xl mx-auto rounded-3xl overflow-hidden shadow-2xl"
        >
          {/* Main Lookbook Image */}
          <Image
            src="https://images.unsplash.com/photo-1503454537195-1dcabb73ffb9?w=1200&h=800&fit=crop"
            alt="Lookbook"
            width={1200}
            height={800}
            sizes="(max-width: 1024px) 100vw, 1024px"
            className="w-full h-auto"
          />

          {/* Interactive Hotspots */}
          {lookbookData.map((hotspot) => (
            <div
              key={hotspot.id}
              className="absolute"
              style={{ left: `${hotspot.x}%`, top: `${hotspot.y}%` }}
            >
              {/* Hotspot Dot */}
              <motion.button
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                whileHover={{ scale: 1.2 }}
                transition={{ delay: hotspot.id * 0.1 }}
                onClick={() => setActiveHotspot(activeHotspot === hotspot.id ? null : hotspot.id)}
                className="relative"
              >
                <div className="w-10 h-10 bg-white rounded-full shadow-xl flex items-center justify-center cursor-pointer hover:bg-primary-50 transition-colors">
                  <div className="w-4 h-4 bg-primary-500 rounded-full animate-ping absolute" />
                  <div className="w-4 h-4 bg-primary-500 rounded-full relative" />
                </div>
              </motion.button>

              {/* Product Popup */}
              <AnimatePresence>
                {activeHotspot === hotspot.id && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 10 }}
                    className="absolute top-full mt-4 left-1/2 -translate-x-1/2 z-20"
                  >
                    <div className="bg-white rounded-2xl shadow-2xl overflow-hidden w-64">
                      <div className="relative h-48">
                        <Image
                          src={hotspot.product.image}
                          alt={hotspot.product.name}
                          fill
                          sizes="256px"
                          className="object-cover"
                        />
                        <button
                          onClick={() => setActiveHotspot(null)}
                          className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm p-1.5 rounded-full hover:bg-white transition"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="p-4">
                        <h3 className="font-bold text-gray-900 mb-2">
                          {hotspot.product.name}
                        </h3>
                        <p className="text-xl font-bold text-primary-600 mb-3">
                          {hotspot.product.price} تومان
                        </p>
                        <a
                          href={hotspot.product.link}
                          className="block w-full bg-primary-500 text-white text-center py-2 rounded-lg font-semibold hover:bg-primary-600 transition"
                        >
                          مشاهده محصول
                        </a>
                      </div>
                    </div>
                    {/* Arrow */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-8 border-r-8 border-b-8 border-transparent border-b-white" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
