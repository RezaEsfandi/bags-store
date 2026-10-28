'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Plus, ShoppingBag } from 'lucide-react'
import Image from 'next/image'

interface Hotspot {
  id: number
  x: number // percentage
  y: number // percentage
  product: {
    id: number
    name: string
    price: string
    image: string
    link: string
  }
}

export default function Lookbook() {
  const [selectedHotspot, setSelectedHotspot] = useState<Hotspot | null>(null)

  // Mock lookbook data
  const lookbooks = [
    {
      id: 1,
      image: '/lookbook/look-1.jpg',
      title: 'کلکسیون بهاره',
      hotspots: [
        {
          id: 1,
          x: 35,
          y: 25,
          product: {
            id: 1,
            name: 'تی‌شرت کتان سفید',
            price: '۴۵۰,۰۰۰ تومان',
            image: '/products/tshirt.jpg',
            link: '/products/1',
          },
        },
        {
          id: 2,
          x: 40,
          y: 60,
          product: {
            id: 2,
            name: 'شلوار جین آبی',
            price: '۸۹۰,۰۰۰ تومان',
            image: '/products/jeans.jpg',
            link: '/products/2',
          },
        },
        {
          id: 3,
          x: 55,
          y: 80,
          product: {
            id: 3,
            name: 'کفش اسنیکر سفید',
            price: '۱,۲۰۰,۰۰۰ تومان',
            image: '/products/sneakers.jpg',
            link: '/products/3',
          },
        },
      ],
    },
    {
      id: 2,
      image: '/lookbook/look-2.jpg',
      title: 'استایل کژوال',
      hotspots: [
        {
          id: 4,
          x: 45,
          y: 30,
          product: {
            id: 4,
            name: 'هودی مشکی',
            price: '۶۵۰,۰۰۰ تومان',
            image: '/products/hoodie.jpg',
            link: '/products/4',
          },
        },
        {
          id: 5,
          x: 50,
          y: 70,
          product: {
            id: 5,
            name: 'شلوار کارگو',
            price: '۷۵۰,۰۰۰ تومان',
            image: '/products/cargo.jpg',
            link: '/products/5',
          },
        },
      ],
    },
  ]

  return (
    <section className="py-20 bg-white">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">
            Lookbook
          </h2>
          <p className="text-lg text-gray-600">
            الهام بگیرید و استایل خود را بسازید
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {lookbooks.map((lookbook, index) => (
            <motion.div
              key={lookbook.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="relative group"
            >
              {/* Lookbook Image */}
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-gray-200">
                {/* Placeholder image with gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-primary-200 via-primary-300 to-primary-400" />
                
                {/* Title overlay */}
                <div className="absolute top-6 left-6 right-6">
                  <h3 className="text-2xl font-bold text-white drop-shadow-lg">
                    {lookbook.title}
                  </h3>
                </div>

                {/* Interactive Hotspots */}
                {lookbook.hotspots.map((hotspot) => (
                  <motion.button
                    key={hotspot.id}
                    onClick={() => setSelectedHotspot(hotspot)}
                    className="absolute w-12 h-12 -translate-x-1/2 -translate-y-1/2 group/hotspot"
                    style={{
                      left: `${hotspot.x}%`,
                      top: `${hotspot.y}%`,
                    }}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                  >
                    {/* Pulse animation */}
                    <span className="absolute inset-0 rounded-full bg-white/30 animate-ping" />
                    
                    {/* Main circle */}
                    <span className="absolute inset-0 rounded-full bg-white border-2 border-white shadow-xl flex items-center justify-center group-hover/hotspot:bg-primary-500 transition-colors">
                      <Plus className="w-6 h-6 text-gray-900 group-hover/hotspot:text-white transition-colors" />
                    </span>
                  </motion.button>
                ))}

                {/* Hover overlay */}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors pointer-events-none" />
              </div>

              {/* Quick info */}
              <div className="mt-4 text-center">
                <p className="text-sm text-gray-600">
                  {lookbook.hotspots.length} محصول در این لوک
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Product Detail Modal */}
      <AnimatePresence>
        {selectedHotspot && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedHotspot(null)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
            />

            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
            >
              <div
                className="bg-white rounded-2xl shadow-2xl max-w-md w-full pointer-events-auto overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Close button */}
                <button
                  onClick={() => setSelectedHotspot(null)}
                  className="absolute top-4 right-4 z-10 w-10 h-10 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-colors shadow-lg"
                >
                  <X className="w-5 h-5" />
                </button>

                {/* Product Image */}
                <div className="relative aspect-square bg-gray-100">
                  <div className="absolute inset-0 bg-gradient-to-br from-gray-100 to-gray-200" />
                </div>

                {/* Product Info */}
                <div className="p-6">
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">
                    {selectedHotspot.product.name}
                  </h3>
                  <p className="text-2xl font-bold text-primary-600 mb-6">
                    {selectedHotspot.product.price}
                  </p>

                  <div className="flex gap-3">
                    <a
                      href={selectedHotspot.product.link}
                      className="flex-1 bg-primary-500 text-white py-3 rounded-lg font-semibold hover:bg-primary-600 transition text-center"
                    >
                      مشاهده محصول
                    </a>
                    <button className="px-6 border-2 border-gray-300 rounded-lg hover:border-primary-500 hover:text-primary-500 transition flex items-center gap-2">
                      <ShoppingBag className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </section>
  )
}
