import Link from 'next/link'
import { ShieldCheck, Truck, RefreshCcw, Sparkles } from 'lucide-react'

export default function HomeHighlights() {
  return (
    <section className="bg-white py-16 md:py-20">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              تجربه خرید مطمئن و حرفه‌ای
            </h2>
            <p className="text-lg text-gray-600 mb-8">
              با خدمات استاندارد، ارسال سریع و تضمین کیفیت، خریدی بدون نگرانی داشته باشید.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 bg-gray-50 rounded-xl p-4">
                <div className="w-10 h-10 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">ارسال سریع</p>
                  <p className="text-sm text-gray-600">تحویل ۲ تا ۴ روز کاری</p>
                </div>
              </div>
              <div className="flex items-start gap-3 bg-gray-50 rounded-xl p-4">
                <div className="w-10 h-10 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">تضمین کیفیت</p>
                  <p className="text-sm text-gray-600">محصولات منتخب و باکیفیت</p>
                </div>
              </div>
              <div className="flex items-start gap-3 bg-gray-50 rounded-xl p-4">
                <div className="w-10 h-10 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center">
                  <RefreshCcw className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">مرجوعی آسان</p>
                  <p className="text-sm text-gray-600">۷ روز ضمانت بازگشت</p>
                </div>
              </div>
              <div className="flex items-start gap-3 bg-gray-50 rounded-xl p-4">
                <div className="w-10 h-10 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">استایل‌های جدید</p>
                  <p className="text-sm text-gray-600">به‌روزترین مدل‌ها</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gradient-to-br from-primary-50 via-white to-gray-50 rounded-2xl p-8 md:p-10 border border-gray-100">
            <h3 className="text-2xl font-bold text-gray-900 mb-4">
              خرید راحت‌تر با پیشنهادهای ویژه
            </h3>
            <p className="text-gray-600 mb-6">
              محصولات محبوب را با قیمت مناسب ببینید و سریع‌تر انتخاب کنید.
            </p>
            <div className="flex flex-wrap gap-3 mb-8">
              <span className="px-3 py-1 bg-white border border-gray-200 rounded-full text-sm text-gray-700">فروش ویژه</span>
              <span className="px-3 py-1 bg-white border border-gray-200 rounded-full text-sm text-gray-700">ارسال رایگان بالای ۵۰۰هزار</span>
              <span className="px-3 py-1 bg-white border border-gray-200 rounded-full text-sm text-gray-700">پشتیبانی ۷/۲۴</span>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center justify-center bg-primary-500 text-white px-6 py-3 rounded-lg hover:bg-primary-600 transition"
            >
              مشاهده محصولات
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
