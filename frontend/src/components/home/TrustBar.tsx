'use client'

import { Truck, Shield, RotateCcw, Headphones } from 'lucide-react'
import { motion } from 'framer-motion'

const features = [
  {
    icon: Truck,
    title: 'ارسال رایگان',
    description: 'برای خریدهای بالای ۵۰۰ هزار تومان'
  },
  {
    icon: Shield,
    title: 'پرداخت امن',
    description: 'با درگاه زرین‌پال'
  },
  {
    icon: RotateCcw,
    title: 'بازگشت آسان',
    description: 'تا ۷ روز ضمانت بازگشت'
  },
  {
    icon: Headphones,
    title: 'پشتیبانی ۲۴/۷',
    description: 'همیشه در خدمت شما'
  }
]

export default function TrustBar() {
  return (
    <div className="bg-gradient-to-r from-gray-50 to-gray-100 py-12">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {features.map((feature, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.1 }}
              className="flex items-start gap-4 p-6 bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex-shrink-0 bg-primary-100 text-primary-600 p-3 rounded-lg">
                <feature.icon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900 mb-1">{feature.title}</h3>
                <p className="text-sm text-gray-600">{feature.description}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  )
}
