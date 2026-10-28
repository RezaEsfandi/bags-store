# Donyaye Koochooloo Storefront Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the complete public storefront as the RTL Persian “دنیای کوچولو” boutique while preserving every existing API-backed commerce flow.

**Architecture:** Introduce a shared storefront design layer and migrate the existing routes onto it without replacing TanStack Query, Zustand, Axios endpoints, or backend payloads. Keep generated editorial assets separate from API product media and compose every route from reusable shell, commerce, and state components.

**Tech Stack:** Next.js 16.3.6, React 19.2, TypeScript, Tailwind CSS 3.3, TanStack Query 5, Zustand 4, Axios, Lucide React, Playwright 1.63.

**Spec:** `docs/superpowers/specs/2026-09-25-donyaye-koochooloo-storefront-design.md`

## Global Constraints

- Do not modify `admin-dashboard` or backend API contracts/business logic.
- Preserve real authentication, product/filter/variant, cart, wishlist, address, shipping, coupon, checkout, ZarinPal, review, order, profile, and newsletter behavior.
- Use `ProductVariant.id` as the cart `variantId`; never substitute mock ids when variants exist.
- Use API product data and media; generated files are editorial assets only.
- All UI is Persian, `dir="rtl"`, responsive at 320px/768px/desktop/wide desktop, and free of horizontal overflow.
- No inert controls, `href="#"`, fake calculations, fake social URLs, or unsupported payment/shipping modes.
- Do not add a UI framework or runtime web-font dependency; use Lucide and local/system Persian-friendly fonts.
- Keep `npm run lint` and `npm run build` green and do not merge the feature branch.

## Review Focus

- Persisted auth/cart hydration must not change server/client markup or hide real counts after mount; Task 2 adds a browser assertion.
- Products with missing image, rating, optional discount, or variants must still render and never add an invalid variant; Tasks 3 and 4 cover both paths.
- API failure, empty lists, and unauthenticated private pages must expose useful Persian recovery states; Tasks 3, 5, and 6 assert them.
- Coupon/shipping totals must come from current responses and retain zero-cost/free-shipping behavior; Task 5 asserts numeric outcomes.
- A 320px viewport must not overflow and mobile filters/navigation/gallery must be independently usable; Tasks 2, 3, and 7 assert viewport behavior.

---

### Task 1: Design tokens, generated assets, and shared primitives

**Files:**
- Modify: `frontend/tailwind.config.js`
- Modify: `frontend/src/app/globals.css`
- Modify: `frontend/src/app/layout.tsx`
- Create: `frontend/src/lib/storefront.ts`
- Create: `frontend/src/components/store/BrandLogo.tsx`
- Create: `frontend/src/components/store/DecorativeBotanicals.tsx`
- Create: `frontend/src/components/store/StorePrimitives.tsx`
- Create: `frontend/src/components/store/TrustBenefits.tsx`
- Create: `frontend/public/images/storefront/*`
- Test: `e2e/storefront-redesign.spec.ts`

**Interfaces:**
- Produces: `STORE_NAV_ITEMS`, `formatPrice(value: number | string): string`, `resolveMediaUrl(value?: string | null): string`, `BrandLogo`, `PageHeroBanner`, `Breadcrumbs`, `SectionHeader`, `EmptyState`, `LoadingSkeleton`, `PriceDisplay`, `RatingDisplay`, `QuantitySelector`, and `TrustBenefits`.
- Consumes: existing Next/Image configuration and Lucide icons.

- [ ] **Step 1: Add the failing brand-system Playwright test**

Assert `/` has `dir=rtl`, accessible “دنیای کوچولو” branding, `--store-primary: #9a623e`, no “Kids Fashion” text, and no horizontal overflow at 320px.

- [ ] **Step 2: Run the focused test and confirm it fails**

Run: `npm run test:e2e -- --grep "storefront brand system"` from the repository root with the storefront server running.

- [ ] **Step 3: Generate and save editorial assets**

Use built-in image generation with `photorealistic-natural` prompts, no text/logos/watermarks, warm sunlight, restrained children’s boutique wardrobe, and RTL-safe negative space. Save final files under `frontend/public/images/storefront/` with stable descriptive names.

- [ ] **Step 4: Implement tokens and shared interfaces**

Implement the exact exports in the Interfaces block. `resolveMediaUrl` returns `/placeholder-product.svg` for empty input; `formatPrice` returns Persian-localized تومان copy without changing numeric values.

- [ ] **Step 5: Update metadata and run static verification**

Run: `npm run lint && npm run build` in `frontend`.
Expected: both exit 0 and metadata contains the Persian brand and tagline.

- [ ] **Step 6: Commit foundation**

Commit message: `feat: build Donyaye Koochooloo design system`

### Task 2: Global header, mobile navigation, footer, and newsletter

**Files:**
- Modify: `frontend/src/components/layout/Header.tsx`
- Modify: `frontend/src/components/layout/Footer.tsx`
- Modify: `frontend/src/components/home/NewsletterSection.tsx`
- Modify: `e2e/storefront-redesign.spec.ts`

**Interfaces:**
- Consumes: `STORE_NAV_ITEMS`, `BrandLogo`, `DecorativeBotanicals`, `publicSiteAPI.subscribeNewsletter`, auth and cart stores.
- Produces: consistent desktop/mobile shell for every route and a newsletter form with real submit states.

- [ ] **Step 1: Extend the shell test**

Assert announcement links use real routes, cart count hydrates from local storage, desktop nav contains only child categories, the mobile menu opens/closes at 320px, and newsletter submission calls `/auth/newsletter/` once.

- [ ] **Step 2: Run the shell test and confirm the current header/footer fail**

Run the focused Playwright test and verify the old English brand or missing mobile drawer causes failure.

- [ ] **Step 3: Rebuild Header and Footer**

Keep `getAuthToken`, `useAuthStore`, and `useCartStore`; use mounted guards only for persisted dynamic content. Close the mobile drawer on route selection and Escape. Render social links only when a real URL is defined.

- [ ] **Step 4: Rework NewsletterSection**

Preserve email validation and `publicSiteAPI.subscribeNewsletter`; remove placeholder anchors and present pending/success/error states in the shared visual language.

- [ ] **Step 5: Verify shell behavior and commit**

Run focused Playwright test, `npm run lint`, and `npm run build`.
Commit message: `feat: redesign storefront shell and navigation`

### Task 3: Home, product discovery, filters, and shared ProductCard

**Files:**
- Modify: `frontend/src/app/page.tsx`
- Modify: `frontend/src/app/products/page.tsx`
- Modify: `frontend/src/app/category/[slug]/page.tsx`
- Modify: `frontend/src/components/product/ProductCardAdvanced.tsx`
- Modify: `frontend/src/components/product/ProductCard.tsx`
- Modify: `frontend/src/components/product/FilterSidebar.tsx`
- Rewrite or remove obsolete conflicting files under `frontend/src/components/home/`
- Create: focused home section components under `frontend/src/components/store/home/`
- Modify: `e2e/storefront-redesign.spec.ts`

**Interfaces:**
- Consumes: product/category/brand/color/size/review APIs and shared primitives.
- Produces: one `ProductCard` contract accepting an API product plus optional wishlist/remove behavior; query-compatible listing/filter UI.

- [ ] **Step 1: Add mocked home/listing acceptance tests**

Mock featured, best-seller, new-arrival, product and taxonomy responses. Assert required home section order, real product names/prices, missing-image fallback, filter query updates, empty/error states, and mobile filter drawer behavior.

- [ ] **Step 2: Run tests and confirm failures against the old composition**

Expected: missing Persian brand sections and old product card/filter markup fail.

- [ ] **Step 3: Implement the shared ProductCard**

Render API title, image, price/old price, rating/count, swatches and real actions. Add-to-cart is enabled only when a valid variant can be selected; otherwise link to PDP. Remove or wrap duplicate card implementations.

- [ ] **Step 4: Rebuild product listing and category route**

Keep existing URL parameter names and API parameter mapping. Present desktop sidebar and mobile drawer from the same state; preserve pagination and active filter removal.

- [ ] **Step 5: Recompose the home page**

Render hero, four category cards, real best sellers, seasonal banner, trust benefits, brand story, approved reviews when available, and newsletter in spec order. Omit unavailable review content gracefully rather than inventing testimonials.

- [ ] **Step 6: Verify and commit discovery**

Run focused Playwright tests, lint and build.
Commit message: `feat: redesign home and product discovery`

### Task 4: Product detail and wishlist

**Files:**
- Modify: `frontend/src/app/products/[slug]/page.tsx`
- Modify: `frontend/src/app/wishlist/page.tsx`
- Modify: `frontend/src/components/product/QuickViewModal.tsx` or remove it if unused
- Create: `frontend/src/components/store/ProductGallery.tsx`
- Create: `frontend/src/components/store/ProductPurchasePanel.tsx`
- Modify: `e2e/storefront-redesign.spec.ts`

**Interfaces:**
- Consumes: `productAPI.get/similar`, `cartAPI`, `wishlistAPI`, cart/auth stores, `ProductCard`, and shared primitives.
- Produces: `resolveSelectedVariant(variants, size, color)` behavior contained in ProductPurchasePanel and reusable gallery rendering.

- [ ] **Step 1: Add variant and wishlist acceptance tests**

Mock a PDP with two valid combinations. Assert only the exact chosen combination’s `id` is posted as `variant_id`, impossible combinations disable Add to Cart, missing variants do not fabricate an id, thumbnails work, and wishlist auth/empty/remove states call real endpoints.

- [ ] **Step 2: Run tests and confirm the visual/interaction failures**

Expected: old gallery, tabs and wishlist state markup do not satisfy assertions.

- [ ] **Step 3: Build gallery and purchase panel**

Use vertical desktop thumbnails and horizontal mobile thumbnails. Preserve current selection semantics, stock constraints, quantity and Zustand/API synchronization; Buy Now uses the same valid variant path before navigating.

- [ ] **Step 4: Rebuild PDP tabs and related products**

Use real description/spec fields and review endpoints where available; display a truthful empty state for absent data.

- [ ] **Step 5: Restyle Wishlist and verify**

Reuse ProductCard, keep persistent API removal, and verify auth-required/loading/empty/populated states.

- [ ] **Step 6: Commit**

Run focused tests, lint and build.
Commit message: `feat: redesign product detail and wishlist`

### Task 5: Cart and checkout journey

**Files:**
- Modify: `frontend/src/app/cart/page.tsx`
- Modify: `frontend/src/app/checkout/page.tsx`
- Create: `frontend/src/components/store/CheckoutProgress.tsx`
- Create: `frontend/src/components/store/OrderSummary.tsx`
- Modify: `e2e/storefront-redesign.spec.ts`

**Interfaces:**
- Consumes: cart store/API, address/shipping/coupon/order/payment APIs, `QuantitySelector`, `PriceDisplay`, and `TrustBenefits`.
- Produces: branded cart rows, reusable `OrderSummary`, and checkout stages without changing `orderAPI.create` or `paymentAPI.initiate` payloads.

- [ ] **Step 1: Add cart/checkout contract tests**

Assert quantity/remove calls retain item ids, selected address and shipping method ids reach create-order, free threshold returns zero shipping, coupon discount changes the displayed total once, and the initiated callback remains `/payment/verify`.

- [ ] **Step 2: Run tests and confirm current layout/state failures**

Expected: missing progress, branded summary and mobile arrangement fail while API mocks document existing contracts.

- [ ] **Step 3: Rebuild cart**

Render real item media/variant/price, quantity and remove behavior, coupon affordance only where functional, trust strip, and API-backed recommendations when available. Stack summary below items on mobile.

- [ ] **Step 4: Extract OrderSummary and CheckoutProgress**

`OrderSummary` receives numeric subtotal/shipping/discount/total and item data; it never calculates from display strings. `CheckoutProgress` receives current step `1 | 2 | 3 | 4`.

- [ ] **Step 5: Recompose checkout around existing mutations**

Preserve address creation, shipping selection, coupon validation, cart synchronization, order creation and ZarinPal redirect. Display only online payment because it is the supported flow.

- [ ] **Step 6: Verify and commit**

Run focused tests, lint and build.
Commit message: `feat: redesign cart and checkout`

### Task 6: Payment, account, orders, reviews, and information pages

**Files:**
- Modify: `frontend/src/app/payment/verify/page.tsx`
- Modify: all pages under `frontend/src/app/auth`, `profile`, `orders`, `addresses`, `reviews`
- Modify: `frontend/src/app/about/page.tsx`
- Modify: `frontend/src/app/contact/page.tsx`
- Modify: `frontend/src/app/faq/page.tsx`
- Modify: `frontend/src/app/shipping/page.tsx`
- Modify: `frontend/src/app/returns/page.tsx`
- Modify: `frontend/src/app/privacy/page.tsx`
- Create: `frontend/src/components/store/AccountShell.tsx`
- Create: `frontend/src/components/store/FormPrimitives.tsx`
- Modify: `e2e/storefront-redesign.spec.ts`

**Interfaces:**
- Consumes: existing auth/order/address/review/payment/contact APIs and global shell.
- Produces: shared account navigation, form/card language, and full-page verify states.

- [ ] **Step 1: Add verify/account/content tests**

Mock payment success/failure and assert `ref_id`, amount, order id, calm error reason and real CTAs. Assert unauthenticated account routes redirect or show auth-required state, forms have labels, and contact submission hits the existing endpoint.

- [ ] **Step 2: Run tests and confirm old generic pages fail**

- [ ] **Step 3: Rebuild payment verify states**

Keep the Strict Mode double-verification guard and clear cart only on success. Use response fields conditionally and never fabricate order details.

- [ ] **Step 4: Apply AccountShell and form primitives**

Preserve each page’s existing query/mutation logic while replacing visual markup. Split oversized page sections only where it reduces repeated presentation code.

- [ ] **Step 5: Restyle informational routes**

Use compact headers, botanical accents and readable prose; preserve contact/newsletter API behavior and remove inert anchors.

- [ ] **Step 6: Verify and commit**

Run focused tests, lint and build.
Commit message: `feat: redesign payment and account flows`

### Task 7: Responsive polish, regression checks, and release evidence

**Files:**
- Modify: `e2e/release-smoke.spec.ts`
- Modify: `e2e/storefront-redesign.spec.ts`
- Modify: any storefront files exposed by verification only

**Interfaces:**
- Consumes: every route and shared component built in Tasks 1–6.
- Produces: release-level evidence and final screenshots/test artifacts; no new product capability.

- [ ] **Step 1: Expand release smoke coverage**

Cover `/`, `/products`, `/wishlist`, `/cart`, `/checkout`, `/auth/login`, `/profile`, `/orders`, `/addresses`, `/reviews`, and payment verify failure. For mocked PDP data, cover `/products/<slug>` and `/orders/<id>`.

- [ ] **Step 2: Add viewport overflow checks**

At widths 320, 768, 1440 and 1920 assert `document.documentElement.scrollWidth <= clientWidth` for public layouts and exercise mobile drawer/filter/gallery controls.

- [ ] **Step 3: Run dependency and production gates**

Run in `frontend`: `npm ci`, `npm audit --audit-level=high`, `npm run lint`, `npm run build`.
Expected: commands exit 0; audit has no high/critical vulnerability.

- [ ] **Step 4: Run backend safety tests**

Run in `backend`: `.\.venv311\Scripts\python.exe manage.py test` if that interpreter exists; otherwise use the repository’s available `.venv` interpreter and report the exact command.

- [ ] **Step 5: Run browser verification and inspect key screenshots**

Start backend/frontend where supported, run `npm run test:e2e`, and inspect desktop/mobile screenshots for RTL, crop, clipping, hydration and console errors. Fix only issues within storefront scope and repeat the failing gate.

- [ ] **Step 6: Commit final polish**

Commit message: `test: verify responsive storefront redesign`

- [ ] **Step 7: Prepare final report**

Report exact routes, shared components, generated asset paths/prompts/tool mode, unchanged backend/admin areas, audit/lint/build/backend/e2e results, responsive viewports, commits, branch and remaining issues.
