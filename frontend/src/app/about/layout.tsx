import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'داستان لیلا',
  description: 'بیشتر از یک کیف، یک حال خوب؛ با دنیای لیلا آشنا شو.',
  alternates: { canonical: '/about' },
}
export default function AboutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
