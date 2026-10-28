import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPublishedStorefront } from '@/lib/published-storefront'

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getPublishedStorefront()).pages.returns
  return { title: page.title, description: page.description, alternates: { canonical: '/returns' } }
}

export default async function PageLayout({ children }: { children: React.ReactNode }) {
  const page = (await getPublishedStorefront()).pages.returns
  if (!page.enabled) notFound()
  return children
}
