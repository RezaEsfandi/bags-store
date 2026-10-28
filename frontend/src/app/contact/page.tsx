'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Clock3, HeartHandshake, MessagesSquare } from 'lucide-react'
import { toast } from 'react-hot-toast'
import ContentPageShell from '@/components/store/ContentPageShell'
import { FormCard, FormField, SubmitButton, TextAreaField } from '@/components/store/FormPrimitives'
import { publicSiteAPI } from '@/lib/api/endpoints'
import { resolveMediaUrl } from '@/lib/storefront'
import { useStorefrontContent } from '@/components/store/StorefrontContentProvider'

const initialForm = { name: '', email: '', mobile: '', subject: '', message: '' }

export default function ContactPage() {
  const { contact, pages, brand } = useStorefrontContent()
  const content = pages.contact
  const [formData, setFormData] = useState(initialForm)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setIsSubmitting(true)
    try {
      await publicSiteAPI.contact(formData)
      setFormData(initialForm)
      toast.success('پیام شما با موفقیت ارسال شد')
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'ارسال پیام انجام نشد')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <ContentPageShell title={content.title} eyebrow={content.eyebrow} description={content.description} image={content.image ? resolveMediaUrl(content.image) : ''}>
      <div className="grid items-start gap-6 md:grid-cols-[1.15fr_.85fr]">
        <FormCard title={content.form_title} description={content.form_description}>
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <FormField label="نام و نام خانوادگی" required value={formData.name} onChange={(event) => setFormData({ ...formData, name: event.target.value })} />
            <FormField label="ایمیل" type="email" required dir="ltr" value={formData.email} onChange={(event) => setFormData({ ...formData, email: event.target.value })} />
            <FormField label="شماره موبایل" type="tel" required dir="ltr" value={formData.mobile} onChange={(event) => setFormData({ ...formData, mobile: event.target.value })} />
            <FormField label="موضوع" required value={formData.subject} onChange={(event) => setFormData({ ...formData, subject: event.target.value })} />
            <TextAreaField label="پیام" required rows={5} wrapperClassName="sm:col-span-2" value={formData.message} onChange={(event) => setFormData({ ...formData, message: event.target.value })} />
            <SubmitButton pending={isSubmitting} className="sm:col-span-2">{isSubmitting ? 'در حال ارسال…' : 'ارسال پیام'}</SubmitButton>
          </form>
        </FormCard>

        <div className="space-y-4">
          {brand.description && <InfoCard icon={<HeartHandshake className="h-6 w-6" />} title={brand.name}>{brand.description}</InfoCard>}
          {(contact.phone || contact.mobile || contact.email || contact.address) && <InfoCard icon={<MessagesSquare className="h-6 w-6" />} title="اطلاعات تماس فروشگاه"><span className="block whitespace-pre-line">{contact.address}</span>{contact.phone && <a className="block" dir="ltr" href={`tel:${contact.phone}`}>{contact.phone}</a>}{contact.mobile && <a className="block" dir="ltr" href={`tel:${contact.mobile}`}>{contact.mobile}</a>}{contact.email && <a className="block" href={`mailto:${contact.email}`}>{contact.email}</a>}</InfoCard>}
          <InfoCard icon={<MessagesSquare className="h-6 w-6" />} title="پاسخ‌گویی پشتیبانی">پیام شما مستقیماً در سامانه پشتیبانی ثبت می‌شود و قابل پیگیری است.</InfoCard>
          <InfoCard icon={<Clock3 className="h-6 w-6" />} title="زمان پاسخ‌گویی">{contact.hours}</InfoCard>
          <InfoCard icon={<HeartHandshake className="h-6 w-6" />} title="پیش از ارسال پیام">پاسخ بسیاری از پرسش‌های خرید، ارسال و بازگشت کالا در بخش <Link href="/faq" className="font-bold text-primary-700">سؤالات متداول</Link> آماده است.</InfoCard>
        </div>
      </div>
    </ContentPageShell>
  )
}

function InfoCard({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return <section className="rounded-store border border-line bg-cream-100 p-5"><div className="grid h-12 w-12 place-items-center rounded-full bg-white text-primary-700 shadow-sm">{icon}</div><h2 className="mt-4 font-black text-ink">{title}</h2><p className="mt-2 text-sm leading-7 text-ink-muted">{children}</p></section>
}
