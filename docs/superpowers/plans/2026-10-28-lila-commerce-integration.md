# LILA Commerce Integration Plan

> **For agentic workers:** Execute the bounded backend and authentication domains in parallel with superpowers:dispatching-parallel-agents; the owner integrates catalog/cart/checkout and verifies the complete system.

**Goal:** Connect the LILA storefront to the existing Django commerce backend so admin products, OTP accounts, server carts/wishlists, addresses, orders and gateway verification work together.

**Architecture:** Preserve existing backend models and payment/stock lifecycle. Replace rendered mock catalog with an explicit typed API adapter and catalog provider; no mock fallback on backend failure. Guest shopping remains local, authenticated shopping uses the server. Checkout creates a server-priced order and redirects only to the configured gateway. Development console OTP/demo gateway remain visibly identified; real provider credentials stay server-side.

**Tech Stack:** Existing Django/DRF, Next.js App Router, React Query, Zustand and Zod.

**Spec:** User request to complete operational store, with frontend critique deferred. Existing design remains; previous demo-only restriction is superseded.

## Global Constraints
- Preserve all current user/design work and existing database/customer edits.
- No deployment, actual charge, SMS send or purchase of services without required external configuration. Inspect configuration readiness without printing secrets.
- Real prices, variant IDs, availability and order totals come from the backend. No browser-generated paid states.
- Keep console OTP/demo gateway available only in development and explicit in UI.
- Existing authentication, admin CRUD, stock reservation, payment verification and order ownership checks must continue passing.

## Interfaces
- Catalog Product gains optional `backendId`; colors gain `variantId`, `filterId`, `price`, `originalPrice`, `size`. Product/Color IDs remain strings in UI.
- Backend public product list adds public `variants` and `specifications` so list/detail use the same authoritative variant data.
- Backend `POST /cart/merge/` accepts `{items:[{variant_id,quantity}]}` and returns a CartSerializer payload. Repeated requests use the maximum valid existing/requested quantity rather than duplicate additions.
- Root shopping store exposes async server-aware add/update/toggleWish/syncAccount/disconnectAccount actions. Auth hook only issues/stores tokens; it must not merge the retired cart store.
- Root provider observes authenticated identity, hydrates guest state, loads catalog, and synchronizes server state. Private caches are cleared between accounts.

## Tasks
- [x] Backend: add and test catalog fields/idempotent merge; inspect OTP/gateway production readiness; add a non-destructive development LILA seed with local photos and launcher support.
- [x] Authentication/account: integrate LILA login/header/account navigation and existing profile/address/order pages; remove old cart merge; harden redirect/error behavior and refresh handling.
- [x] Catalog/state: test and implement API mapping, live server loading, filters and local-to-account synchronization; update all shared product components to consume live data and variant pricing.
- [x] Checkout/payment: validate address/shipping/coupon, create backend order once, redirect to gateway, handle failed initiation/retry/cancel and server-verified callback; connect newsletter and editable store content.
- [x] Verify: backend tests/migrations, frontend unit/lint/type/build, admin build and browser flow OTP→catalog→cart→address→order→demo gateway→callback→order tracking, failed/repeated payment and stock checks.

## Review Focus
- Idempotent cart merge and checkout retry must not duplicate orders or stock reservations.
- Expired login and account switching must not expose another customer's cart, wishlist, addresses or orders.
- Price differences and size/color combinations must preserve variant identity; server stock conflicts stay recoverable.
- Missing/failed services show errors and never silently fall back to fake purchase success.
- Unconfigured live SMS/gateway remains a clearly reported external prerequisite, with code and development end-to-end tests completed autonomously.

## Ledger
- Working on existing `feat/lila-storefront` in supplied checkout; previous design changes are preserved.
- User explicitly requested full implementation; no additional planning approval is required.

- Added public variant/specification catalog contracts, account-scoped MAX cart merge and per-account idempotent order keys; applied orders migration 0003.
- Imported LILA products/photos and initial editable content without overwriting existing products, inventory or published content. Local SQLite backup retained under .local/delivery-backups.
- Replaced runtime mock catalog/cart/checkout with typed API adapters and server-backed account workflows; newsletter and content now use existing APIs.
- Review found and resolved cross-tab session isolation and guest-migration recovery issues, with failing-first regression tests and independent re-review.
- Browser checks exposed and resolved cached configuration hydration mismatch and local order-photo optimization failure.
- Fresh verification: 144 Django tests, 54 frontend Node tests, 18 Python tooling tests; lint, production frontend/admin builds, migration drift check and launcher syntax pass. All 10 production-browser tests passed, including real server order/payment recovery and admin order visibility. Real admin UI login, product listing and order listing also passed.
- External prerequisite remains exactly as user accepted: live SMS/provider accounts and credentials are not yet available. No live SMS, bank charge or deployment performed.
