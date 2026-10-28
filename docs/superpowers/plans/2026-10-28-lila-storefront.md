# LILA Storefront Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build the integrated Persian LILA boutique from the supplied visual reference.

**Architecture:** Retain the existing Next.js App Router application and backend source. Introduce an independent typed demo catalog/repository and a versioned local shopping store, then shared UI for all requested routes. Existing backend commerce remains available for future integration; new demo checkout never calls payments.

**Tech Stack:** Existing Next.js 16, React 19, TypeScript, Tailwind 3, Framer Motion, Lucide, Zustand, React Hook Form; add Radix-backed shadcn primitives, Zod and locally bundled Vazirmatn.

**Spec:** `docs/LILA-BRIEF.md`, plus the supplied homepage image.

## Global Constraints

- RTL first; `lang="fa" dir="rtl"`; semantic design tokens with the exact supplied palette.
- Local imagery and font; explicit fictional product provenance; no invented contact accounts.
- Preserve useful existing backend/admin code. Implement `/shop` and `/shop/[slug]`; retain `/products` aliases.
- Prices in integer toman. Persist shopping state without hydration mismatches. Demo checkout is clearly labelled and performs no payment.
- Execute autonomously in the supplied checkout on `feat/lila-storefront`; no deployment or broad dependency upgrades.

## Review Focus

- Invalid URL filters must remain recoverable and searchable Persian text must normalize Arabic letter variants.
- Cart variants must remain distinct; unavailable variants and stale/invalid persisted entries must never be purchasable.
- Refreshes must restore wishlist/cart with correct integer totals and no hydration warnings.
- Dialogs must trap/restore focus, close on Escape, and fit at 360px without horizontal overflow.
- Checkout must validate Persian phone/address inputs and never imply actual payment or transmission.

### Task 1: Catalog and shopping rules
**Files:** `frontend/src/lib/lila/{types,catalog,commerce}.ts`, `frontend/src/store/lila-store.ts`, `frontend/tests/lila-commerce.test.mjs`.
**Interfaces:** Product typed catalog; `filterProducts(products, filters)`, `addCartItem`, `updateCartItem`, `cartTotals`; Zustand state for cart/wishlist/dialogs.
- [x] Write failing behavior tests for search/filter/sort, variant identity, stock limits and corrupt persistence; run to verify red.
- [x] Implement typed products (24+), filters and integer calculations, then local shopping persistence.
- [x] Run unit tests and existing server API tests; expected all pass.

### Task 2: Design system and homepage
**Files:** `frontend/src/components/lila/*`, `frontend/src/components/ui/*`, `frontend/src/app/{layout,providers,page,globals.css}`, `frontend/public/images/lila/*`, `frontend/DESIGN.md`.
**Interfaces:** Shared Button/Dialog/Sheet, Header/Footer, ProductCard/Grid, overlays, brand configuration and local images.
- [x] Establish semantic palette, local font, accessible primitives and reduced-motion provider.
- [x] Implement reference-led homepage, shared navigation, search overlay, quick view, cart drawer and newsletter validation.
- [x] Verify desktop/mobile rendering, keyboard dialogs and functional product actions.

### Task 3: Shopping routes
**Files:** `frontend/src/app/shop/**`, existing product/category/wishlist/cart/checkout/about pages, `frontend/src/app/{not-found,loading,error}.tsx`.
**Interfaces:** Catalog uses URL filters; detail uses typed slugs and same variant/cart rules as quick view; checkout consumes current cart.
- [x] Build URL-synchronized filters, sorting, search, active chips and mobile filters.
- [x] Build gallery/swipe/zoom, variant selection, quantity, related products and sticky mobile purchase.
- [x] Build persistent wishlist/cart and validated mock checkout, about, empty/loading/error/404 states.
- [x] Verify empty/out-of-stock/unknown-slug cases and route aliases.

### Task 4: Verification and handoff
**Files:** `e2e/lila.spec.ts`, `frontend/DESIGN.md`, `docs/LILA-IMPLEMENTATION.md`.
- [x] Exercise responsive widths 360/390/768/1024/1440, search/filter/cart/wishlist persistence and checkout using Playwright.
- [x] Inspect screenshots against reference and fix observed issues; run lint, TypeScript, server/domain tests and production build.
- [x] Record results, assets/prompts, run instructions and demo/backend limitations. Leave reviewable changes on feature branch.

## Execution ledger

- Baseline: existing server API tests pass (5/5). Working tree initially clean.
- Ruling: user explicitly requested autonomous implementation; proceed without additional design approval gates.
- Ruling: work in supplied checkout on a new branch; no worktree is needed for this single-owner task.

- Task 1: complete — 24 unique local-photo products, typed filters/cart rules, 13 domain/API tests pass.
- Task 2: complete — all reference sections and shared accessible UI; 28 generated photos saved locally as WebP with documented prompts.
- Task 3: complete — requested routes, galleries, filters, persistent shopping state and validated mock checkout integrated.
- Task 4: complete — lint/typecheck/build pass; 8 Playwright tests pass and 2 production smoke/responsive checks pass. Reviewer findings all reproduced, fixed and regression-tested.
- Review rulings: visual reference fidelity assessed by owner via screenshots; no live backend integration intentionally, as user requested mock catalog/checkout.
- Final state: changes retained in supplied checkout on feat/lila-storefront; no merge/push/deployment requested.

- Final visual fix: native fieldset legends prevent color controls escaping the sidebar; desktop containment regression and mobile filters pass. Final production build and all 8 production browser tests pass (17.6s).
