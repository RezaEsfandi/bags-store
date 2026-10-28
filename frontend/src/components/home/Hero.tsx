'use client'

import Link from 'next/link'

export default function Hero() {
  return (
    <section className="bg-gradient-to-r from-primary-500 to-secondary-500 text-white py-20">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl">
          <h1 className="text-5xl font-bold mb-4">
            لباس‌های شیک و با کیفیت برای کودکان
          </h1>
          <p className="text-xl mb-8">
            بهترین برندهای لباس کودک با تخفیف‌های ویژه
          </p>
          <div className="flex space-x-4 space-x-reverse">
            <Link
              href="/products"
              className="bg-white text-primary-500 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition"
            >
              خرید کنید
            </Link>
            <Link
              href="/categories"
              className="border-2 border-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-primary-500 transition"
            >
              دسته‌بندی‌ها
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
