# Historical foundation browser contracts

These `.legacy.ts` files preserve the original clothing-theme UI contracts. They are not current LILA tests: they assume the retired cart store, API-seeded browser-only product pages, fabricated review fields, and an authenticated-only wishlist. Re-enabling them requires the original frontend, not skipping assertions against LILA.

Current executable coverage replaces those contracts:

| Former contract | Current coverage |
| --- | --- |
| Header, mobile menu, search, responsive layouts, gallery and quick view | `lila.spec.ts`, `lila-refinements.spec.ts`, `lila-quality.spec.ts`, `prelaunch-production.spec.ts` |
| Guest variant cart persistence, quantity/removal, wishlist | `lila.spec.ts`, `generic-commerce.spec.ts`, `prelaunch-production.spec.ts`, Node shopping-session tests |
| Login, merge, address, checkout, totals, payment success/failure/retry, reload | `lila-commerce.spec.ts` against the isolated real development API, backend order/payment tests |
| Account isolation, interrupted migration, stale cart/private requests | Node auth-account/shopping-session tests plus backend ownership tests |
| Published merchant content | `admin-content-editor.spec.ts`, optional real `admin-content-integration.spec.ts`, backend storefront tests and production `verify-stack` |
| Admin CRUD, pagination, product identity and media | Active admin-operations/admin-readiness/catalog-control/generic-commerce specs |
| OTP unavailable, accessibility, safe SEO and canonical URLs | `lila-quality.spec.ts`, `prelaunch-production.spec.ts`, production verification scripts |

Production browser runs use a disposable Compose fixture. Development commerce is a separate explicitly opted-in CI job and never runs with real provider credentials.
