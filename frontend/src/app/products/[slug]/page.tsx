import { permanentRedirect } from 'next/navigation'

export default async function LegacyProductPage({ params }: { params: Promise<{ slug: string }> }) {
  permanentRedirect(`/shop/${encodeURIComponent((await params).slug)}`)
}
