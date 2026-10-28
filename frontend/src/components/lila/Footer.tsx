'use client'
import Link from 'next/link'
import { ArrowLeft, Heart, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { z } from 'zod'
import { Brand } from './Brand'
import { useStoreConfig } from './CatalogProvider'
import { publicSiteAPI } from '@/lib/api/endpoints'
import { shoppingError } from '@/store/lila-store'
import { useStorefrontContent } from '@/components/store/StorefrontContentProvider'
import { isPublishedStorefrontLink } from '@/lib/storefront-content'

export function Footer() {
  const content = useStorefrontContent()
  const { footer, contact } = content
  const {data:config}=useStoreConfig(),[pending,setPending]=useState(false)
  const [email, setEmail] = useState(''),
    [status, setStatus] = useState(''),
    [error, setError] = useState(false)
  return (
    <footer className="lila-footer">
      <div className="footer-grid container-lila">
        <div className="footer-brand">
          <Brand />
          <p>{footer.description || content.brand.description}</p>
          {footer.credit_text && <span className="footer-note">
            <Heart size={14} /> {footer.credit_text}
          </span>}
          {(contact.phone || contact.mobile || contact.email || contact.address || contact.hours || contact.instagram || contact.telegram || contact.whatsapp) && <address className="text-xs not-italic leading-7">
            {contact.phone && <div><a href={`tel:${contact.phone}`} dir="ltr">{contact.phone}</a></div>}
            {contact.mobile && <div><a href={`tel:${contact.mobile}`} dir="ltr">{contact.mobile}</a></div>}
            {contact.email && <div><a href={`mailto:${contact.email}`}>{contact.email}</a></div>}
            {contact.address && <div>{contact.address}</div>}
            {contact.hours && <div>{contact.hours}</div>}
            {contact.instagram && <div><a href={contact.instagram} rel="noopener noreferrer">اینستاگرام</a></div>}
            {contact.telegram && <div><a href={contact.telegram} rel="noopener noreferrer">تلگرام</a></div>}
            {contact.whatsapp && <div><a href={contact.whatsapp} rel="noopener noreferrer">واتساپ</a></div>}
          </address>}
        </div>
        <div className="footer-links">
          <h3>{footer.about_title}</h3>
          {footer.about_links.filter(item => isPublishedStorefrontLink(content, item.href)).map(item => <Link href={item.href} key={`${item.href}-${item.label}`}>{item.label}</Link>)}
        </div>
        <div className="footer-links">
          <h3>{footer.customer_title}</h3>
          {footer.customer_links.filter(item => isPublishedStorefrontLink(content, item.href)).map(item => <Link href={item.href} key={`${item.href}-${item.label}`}>{item.label}</Link>)}
        </div>
        <div className="newsletter">
          <h3>
            {footer.newsletter_title} <Sparkles size={16} />
          </h3>
          <p>{footer.newsletter_text}</p>
          <form
            noValidate
            onSubmit={async (e) => {
              e.preventDefault()
              const valid = z.email().safeParse(email.trim())
              setError(!valid.success)
              if (!valid.success) {
                setStatus('یه ایمیل معتبر وارد کن.')
                return
              }
              setPending(true)
              try{await publicSiteAPI.subscribeNewsletter(valid.data);setStatus('عضویتت ثبت شد؛ خبرهای تازه رو با تو در میون می‌ذاریم.');setEmail('')}
              catch(error){setError(true);setStatus(shoppingError(error))}
              finally{setPending(false)}
            }}
          >
            <label htmlFor="newsletter-email" className="sr-only">
              ایمیل شما
            </label>
            <input
              id="newsletter-email"
              type="email"
              dir="ltr"
              placeholder="ایمیل شما"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={error}
              aria-describedby="newsletter-status"
            />
            <button type="submit" disabled={pending} aria-label="عضویت در خبرنامه">
              <ArrowLeft size={19} />
            </button>
          </form>
          <p
            id="newsletter-status"
            role="status"
            className={error ? 'form-error' : 'newsletter-status'}
          >
            {status || 'با عضویت، خبرهای تازهٔ فروشگاه را دریافت کن.'}
          </p>
        </div>
      </div>
      <div className="footer-bottom container-lila">
        <span>{footer.copyright}</span>
        {config?.demo_mode && <span>محیط توسعه · پرداخت آزمایشی</span>}
      </div>
    </footer>
  )
}
