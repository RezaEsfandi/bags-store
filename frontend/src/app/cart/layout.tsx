import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'سبد خرید', robots: { index: false, follow: false } }

export default function RouteLayout({ children }: { children: React.ReactNode }) { return children }
