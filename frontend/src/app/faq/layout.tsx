import type { Metadata } from 'next'
import { getPublishedStorefront } from '@/lib/published-storefront'

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getPublishedStorefront()).pages.faq
  return { title: page.title, description: page.description, alternates: { canonical: '/faq' } }
}

export default async function PageLayout({ children }: { children: React.ReactNode }) {
  return children
}
