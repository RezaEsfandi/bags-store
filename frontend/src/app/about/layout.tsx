import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getPublishedStorefront } from '@/lib/published-storefront'

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getPublishedStorefront()).pages.about
  return { title: page.title, description: page.description, alternates: { canonical: '/about' } }
}

export default async function PageLayout({ children }: { children: React.ReactNode }) {
  const page = (await getPublishedStorefront()).pages.about
  if (!page.enabled) notFound()
  return children
}
