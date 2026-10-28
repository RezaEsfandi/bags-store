import ProductCardAdvanced, { StoreProduct } from '@/components/product/ProductCardAdvanced'
import { EmptyState, LoadingSkeleton } from '@/components/store/StorePrimitives'
import { PackageSearch } from 'lucide-react'

export default function ProductCarousel({ products, isLoading = false }: { products: StoreProduct[]; isLoading?: boolean }) {
  if (isLoading) return <LoadingSkeleton count={5} className="lg:grid-cols-5" />
  if (!products.length) return <EmptyState icon={<PackageSearch className="h-6 w-6" />} title="به‌زودی انتخاب‌های تازه می‌رسند" description="محصولات این بخش در حال به‌روزرسانی‌اند." />

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
      {products.slice(0, 10).map((product) => <ProductCardAdvanced key={product.id} product={product} />)}
    </div>
  )
}
