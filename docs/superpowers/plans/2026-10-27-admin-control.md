# Complete administration control plan

**Goal:** The owner can manage catalog data and published storefront content in the administration application; changes affect the public storefront after refresh. Preserve the existing purchase flow and prior fixes.

**Scope:** Catalog taxonomies/options, all product business/SEO fields, product image metadata/order/primary selection, brand/category artwork; store identity/contact/social links, navigation/footer links, announcements, home banners/cards/story/section visibility, service benefits, information pages and FAQ. Existing order/customer/review/coupon/shipping/message controls remain. Technical deployment and provider credentials stay in environment configuration.

## Independent workstreams and ownership

1. Catalog controls: `backend/products/**`, admin `CatalogOptions`, `Categories`, `Brands`, `ProductAdd`, `Media`; catalog regression tests. Add missing edit/activation/order fields and complete metadata/media controls. Preserve referenced identities and history.
2. Published content API and editor: `backend/accounts/storefront*`, integration in accounts views/urls/tests, new `admin-dashboard/src/pages/SiteContent.tsx`. Use the existing SiteSetting key `storefront_content`, with strict typed validation and safe asset upload. Do not expose generic settings/secrets. Supply defaults matching current storefront.
3. Storefront integration (root agent): content provider/types; Header, Footer, BrandLogo, TrustBenefits, HomeStorefront, content pages and SEO consume published data. Wire editor route/menu. Add end-to-end controls that save in admin and verify the real public result.

## Published API contract

- `GET /api/v1/auth/storefront/`: complete version=1 content object, defaults merged with stored validated overrides.
- `GET/PUT /api/v1/auth/admin/storefront/`: same content object; staff only; PUT validates the entire object, persists atomically in SiteSetting.
- `POST /api/v1/auth/admin/storefront/assets/`: staff only multipart `image`, returns `{url}`. Only valid raster images, bounded size; server-generated storage name. No HTML/script upload.
- Shape below is binding; extra implementation details may be settled without changing these names.

```
version: 1
brand: {name, tagline, description, logo, logo_alt}
contact: {phone, mobile, email, address, hours, instagram, telegram, whatsapp}
announcement: {enabled, text, href}
navigation: [{label, href, accent, enabled}]
footer: {description, newsletter_title, newsletter_text, customer_links:[{label,href}], about_links:[{label,href}]}
home:
  hero: {enabled, eyebrow, title, description, image, primary_label, primary_href, secondary_label, secondary_href}
  categories: [{title, subtitle, image, href, enabled}]
  best_sellers: {enabled, title, subtitle, link_label, href}
  seasonal: {enabled, eyebrow, title, description, image, cta_label, cta_href}
  story: {enabled, eyebrow, title, description, image, cta_label, cta_href}
  testimonials: {enabled, title, subtitle}
benefits: [{title, description, icon, enabled}]  // icon: shield/truck/refresh/feather/package
pages:
  about/privacy/returns/shipping: {enabled, title, eyebrow, description, image, sections:[{title,body}], cta_label, cta_href}
  contact: {title,eyebrow,description,image,form_title,form_description}
  faq: {title,eyebrow,description,items:[{question,answer}],cta_title,cta_description,cta_label,cta_href}
seo: {title, description}
```

## Constraints

- Existing dirty worktree contains completed authorized work: do not discard or commit unrelated work; no deployment.
- Preserve Persian/RTL styling and default texts so existing browser contracts remain valid.
- Content is plain text; no unsafe innerHTML. Links accept internal paths or https URLs, no javascript/data/protocol-relative links; image URLs accept known local asset paths or HTTP(S).
- Catalog edits must roundtrip existing fields and preserve identifiers/reservations. Referenced option deletion returns a useful conflict.
- Frontend metadata fields from product serializer must actually reach metadata output.
- Public provider handles API outage/invalid responses through existing/default content.

## Verification and ledger

- [x] Catalog tests first, implementation and scoped tests.
- [x] Published API validation, staff authorization and image upload tests first, editor implemented.
- [x] Browser tests first for an option edit, published banner/menu/page change, media changes and settings persistence.
- [x] Storefront consumes published fields; no raw JSON editing for ordinary content.
- [x] Full Django tests, migration checks, admin build, frontend lint/build, full browser and live integration.
- [x] Independent review and a clear Persian capability matrix in delivery docs.

Baseline from prior task: 63 Django and 38 browser tests passed; both builds and dependency audits passed. New user request explicitly broadens administration scope. Implementation proceeds under that authorization.

Review findings resolved: disabled options/categories/brands now affect public listings, selected prices, quick add, cart writes and checkout while preserving historical reservations. Order filters/paging now reach the API; customer/review/coupon/report lists expose every page; shipping display order, customer profile and order notes are editable. Pending orders can be cancelled with reservation release only when no payment is active/successful. Payment badges reflect real payment records rather than treating every cancellation as a refund. Coupon date editing preserves local time.

Visual review: removed hardcoded header counters and fake notification badge, linked messages/dashboard, wired header search through the products URL and API including variant SKU, removed the dead profile link, and kept sidebar navigation/account controls reachable on tall content forms. A regression test covers header search routing and messages navigation.

The publication contract also includes `service_navigation` (label/href/enabled), footer column headings/story link text/credit text, copyright, automatic category navigation and section headings. Disabled information pages return 404, disappear from sitemap and are filtered out of shell navigation. Drafts survive sidebar navigation in session storage; media previews resolve the correct API/store origins. Backend and frontend fallback defaults match.

Final verification: 89 Django tests pass; frontend lint/build and admin build pass; migration generation/application and Docker Compose configuration checks pass. All 52 browser tests pass in one stable final run (`.local/admin-control-delivery`), including real demo checkout and image-backed product creation/edit. Real staff publishing test verifies uploaded logo, menu, brand, banner, SEO and about-page changes in the actual public store, restores original data, and checks disabled-page 404/sitemap/navigation behavior. Fresh staff visits to 17 admin routes produced no JavaScript errors or failed API responses; live SKU search returned the correct product. Fixed browser assertions wait for product-save navigation and target the product h1; newsletter inputs wait for hydration. No application edits ran during the final suite.
