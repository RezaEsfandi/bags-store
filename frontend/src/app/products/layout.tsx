import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'محصولات', alternates: { canonical: '/products' } }

export default function RouteLayout({ children }: { children: React.ReactNode }) { return children }
