# LILA design system

The supplied Persian boutique reference is the primary art direction. The design uses original generated photography, a quiet cream canvas, blush/lilac accents and editorial product composition. The existing Next.js App Router project is retained.

## Tokens

| Role | Value |
| --- | --- |
| Background | `#FFFCFA` |
| Surface | `#FFFFFF` |
| Soft lilac | `#F1E9FA` |
| Blush | `#F8DDE7` |
| Pastel purple | `#E9D5F0` |
| Primary | `#674A78` |
| Primary hover | `#543B64` |
| Text | `#302A35` |
| Secondary text | `#77717B` |
| Border | `#EAE4EC` |

Semantic CSS variables live in `src/app/globals.css`. Layout/component styles are separated into `lila.css` and `lila-shopping.css`; legacy Tailwind colors are aligned where shared. Cream/white dominates, with pastel editorial surfaces and restrained mauve controls. Burgundy headlines follow the reference. Product badges use dark text on pale pink for legibility.

## Typography and spacing

Vazirmatn variable Arabic font is self-hosted through `next/font/local` from the Fontsource package; rendering makes no Google Fonts requests. Tahoma/Arial provide fallback Latin glyphs. Hero type scales from 34px mobile to 58px desktop, page titles 28–34px, section titles 24–30px, body 12–16px with generous Persian line heights. Prices use `Intl.NumberFormat('fa-IR')`, integer toman and natural Persian punctuation.

The main container is at most 1320px, with 40px desktop, 24px tablet and 16px mobile side space. Spacing follows 4/8px increments with optical adjustments. Buttons use 11px radii; imagery and surfaces use 10–16px. Shadows are reserved for overlays and a restrained card hover.

## Components

- `components/ui`: source-owned shadcn-style CVA/Slot Button and Radix-backed accessible Dialog/Sheet foundation. `components.json` records RTL/Tailwind settings.
- `components/lila`: shared brand/header/footer, homepage editorial sections, product card/grid, URL-driven catalog, gallery, purchase controls, cart lines/summary, search/quick-view/cart overlays and server checkout.
- `lib/lila/api-catalog.ts`, `catalog-api.ts` and `server-catalog.ts`: typed live API mapping and client/server loading. `catalog.ts` retains the original seed fixtures and price formatting; rendered products come from Django.
- `store/lila-store.ts`: versioned guest persistence (`lila-commerce-v2`) and authenticated server synchronization. Transient dialogs and private account shopping state are never persisted as guest selections. Explicit hydration preserves matching initial renders.
- Published branding, editorial content and newsletter use the existing storefront/admin APIs; initial LILA defaults are mirrored in the backend fixture and frontend content defaults.

All main routes share the same product/card/variant/cart rules. Empty, loading, error and 404 states are intentional designs. The footer omits social/contact links until verified accounts are supplied.

## Responsive rules

- Above 1023px: centered desktop navigation, six homepage products per row, four catalog columns with a filter sidebar (three at narrower desktop widths), split editorial hero and product detail.
- 768–1023px: three product columns, compact spacing, filter drawer, three editorial look images.
- Below 768px: compact header and right-opening mobile menu; stacked hero; horizontal category/color scrolling; two-column products; mobile filters; stacked product gallery/purchase information; fixed mobile purchase bar.
- Touch actions remain visible on smaller screens. Gallery supports swipe, thumbnails, previous/next controls and an accessible zoom dialog.
- The product gallery contains the full photo and caps its desktop height at 560px and the available viewport height; mobile uses at most 60svh. Shared page headings and breadcrumbs use compact spacing.
- Main and mobile navigation track the collection query, so new arrivals and sale selections remain active through navigation and browser history.
- Checkout shows product photos, selected variant, quantity, unit price and row total before the address form. After order creation it renders saved order items, including after reload, independently of the now-empty cart.
- Requested widths: 360, 390, 768, 1024 and 1440px, covered by browser checks. Main shopping routes are also checked at mobile/desktop widths.

## Interaction and accessibility

Microinteractions use 150–250ms CSS transitions. Radix dialog surfaces animate for 180–250ms; Motion provides card feedback, subtle one-time product-section reveals and gallery crossfades. `MotionConfig reducedMotion="user"` plus CSS reduced-motion rules disable unnecessary movement. Animations favor opacity/translation.

Semantic landmarks, Persian document language, RTL DirectionProvider, skip link, keyboard focus rings, focus-trapped dialogs, Escape dismissal and opener-focus restoration are included. Dialog descriptions and labelled inputs support screen readers. Stock-disabled colors remain selectable for inspection while purchase is disabled.

## Operational boundaries

The seeded product photos, prices and specifications are sample business data, stored in Django and editable in admin. Additional colors do not have separate photography; the purchase panel discloses this. The second image is a generated-source detail crop. Checkout creates server-priced orders and uses backend payment verification; development replaces only the external SMS/banking services with console OTP and an explicitly labelled demo gateway. Newsletter subscriptions are saved by the backend. Real sales require configured providers and verified inventory, imagery, policies and contact details. See `public/images/lila/ASSETS.md` for asset provenance and `../docs/LILA-IMPLEMENTATION.md` for operation.
