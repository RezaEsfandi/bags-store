import type { Metadata } from 'next'
import './globals.css'
import './lila.css'
import './lila-shopping.css'
import { Providers } from './providers'
import { Header } from '@/components/lila/Header'
import { Footer } from '@/components/lila/Footer'
import localFont from 'next/font/local'
import { siteUrl } from '@/lib/seo'
import { getServerCatalog } from '@/lib/lila/server-catalog'
import { getPublishedStorefront } from '@/lib/published-storefront'
const vazirmatn = localFont({
  src: '../../node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-arabic-wght-normal.woff2',
  variable: '--font-vazirmatn',
  display: 'swap',
  weight: '100 900',
})

export async function generateMetadata(): Promise<Metadata> {
  const content=await getPublishedStorefront()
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
  const [initialCatalog,initialContent]=await Promise.all([getServerCatalog(),getPublishedStorefront()])
  return (
    <html
      lang="fa"
      dir="rtl"
      data-scroll-behavior="smooth"
      className={vazirmatn.variable}
    >
      <body className="bg-cream-50 font-sans text-ink antialiased">
        <Providers initialCatalog={initialCatalog} initialContent={initialContent}>
          <a href="#main-content" className="skip-link">
            رفتن به محتوای اصلی
          </a>
          <Header />
          <main id="main-content" className="min-h-[50vh]" tabIndex={-1}>
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  )
}
