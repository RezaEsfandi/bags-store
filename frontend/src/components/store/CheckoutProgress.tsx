import { Check, CreditCard, MapPin, PackageCheck, ShoppingBag } from 'lucide-react'

const steps = [
  { id: 1, label: 'سبد خرید', icon: ShoppingBag },
  { id: 2, label: 'اطلاعات ارسال', icon: MapPin },
  { id: 3, label: 'پرداخت', icon: CreditCard },
  { id: 4, label: 'تکمیل سفارش', icon: PackageCheck },
] as const

export default function CheckoutProgress({ current }: { current: 1 | 2 | 3 | 4 }) {
  return (
    <nav aria-label="مراحل تکمیل سفارش" className="rounded-store border border-line bg-white px-3 py-4 shadow-sm md:px-6">
      <ol className="grid grid-cols-4">
        {steps.map(({ id, label, icon: Icon }, index) => {
          const complete = id < current
          const active = id === current
          return (
            <li key={id} className="relative flex min-w-0 flex-col items-center text-center">
              {index > 0 && <span className={`absolute right-[-50%] top-5 h-px w-full ${id <= current ? 'bg-primary-500' : 'bg-line'}`} aria-hidden="true" />}
              <span className={`relative z-10 grid h-10 w-10 place-items-center rounded-full border-2 ${complete ? 'border-primary-600 bg-primary-600 text-white' : active ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-line bg-cream-50 text-ink-muted'}`}>
                {complete ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
              </span>
              <span className={`mt-2 truncate text-[10px] font-bold sm:text-xs ${active ? 'text-primary-700' : complete ? 'text-ink' : 'text-ink-muted'}`}>{label}</span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
