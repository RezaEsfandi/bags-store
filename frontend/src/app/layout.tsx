import type { Metadata } from 'next'
import './globals.css'
import { Providers } from './providers'
import Header from '@/components/layout/Header'
import Footer from '@/components/layout/Footer'
import { siteUrl } from '@/lib/seo'
import { getPublishedStorefront } from '@/lib/published-storefront'

export async function generateMetadata(): Promise<Metadata> {
  const content = await getPublishedStorefront()
  return {
  metadataBase: new URL(siteUrl),
  openGraph: { locale: 'fa_IR', type: 'website', siteName: content.brand.name },
  title: {
    default: content.seo.title,
    template: `%s | ${content.brand.name}`,
  },
  description: content.seo.description,
  }
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const content = await getPublishedStorefront()
  return (
    <html lang="fa" dir="rtl" data-scroll-behavior="smooth">
      <body className="bg-cream-50 font-sans text-ink antialiased">
        <Providers initialContent={content}>
          <Header />
          <main className="min-h-screen">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  )
}
