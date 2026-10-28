import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
export function SectionHeading({
  title,
  subtitle,
  href,
}: {
  title: string
  subtitle?: string
  href?: string
}) {
  return (
    <div className="section-heading">
      <div>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="view-all">
          دیدن همه <ArrowLeft size={15} />
        </Link>
      )}
    </div>
  )
}
