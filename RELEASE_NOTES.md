# LILA Release Notes

Current branch: `feat/lila-storefront`; prelaunch work dated 2026-10-28–29.

- Persian RTL storefront connected to live catalog, variant prices/stock, OTP, account cart/wishlist, addresses, server checkout and retry-safe payment.
- Full-order return request, review, confirmed receipt, optional sellable restock and manual refund evidence. Damaged returns can be refunded without increasing stock. Internal refund notes stay private; no automatic money transfer.
- Explicit orders/inventory/content staff roles, server permissions, guarded admin routes and owner-only staff management.
- Product/Offer and breadcrumb JSON-LD with safe serialization, actual variant prices in IRR, canonical redirects and sitemap.
- Accessibility checks, labelled search/keyboard focus, improved text contrast, batches of twelve catalog cards and repeatable mobile lab measurements.
- CI separates production browser contracts from seeded development commerce tests and runs all frontend Node tests.
- Secure Docker context, read-only merchant audit, Persian content worksheet and CSV preparation template.

Current validation evidence and limits: [prelaunch verification](docs/PRELAUNCH-VERIFICATION.md). Real SMS/payment accounts, hosting/domain and verified merchant content are still external activation requirements.

## Historical foundation release

The following records an earlier foundation release; its branch names and test counts are not the current LILA release.

Target branch: `main`  
Source branch: `fix/p0-stabilize`

## Summary

This release turns the original prototype into a verifiable deployable application.
It consolidates the runtime architecture, adds missing business flows, removes
stale duplicate implementations, hardens configuration/security defaults, and
adds production-grade CI and Docker verification.

## Backend

- Added/finished account, catalog, wishlist, review, checkout, shipping, coupon,
  payment, order lifecycle, and admin API flows.
- Added inventory reservation/release handling with Celery cleanup.
- Added health/readiness endpoints and production deploy checks.
- Added PostgreSQL production configuration while retaining SQLite for local development.
- Added tests across accounts, products, orders, payments, reviews, and config.
- Removed or neutralized obsolete duplicate prototype implementations.

## Storefront

- Updated to Next.js 16 / React 19.
- Completed API client/auth integration, wishlist, reviews, checkout, coupons,
  shipping, order/payment flow, and product filtering.
- Removed the public test route.
- Replaced important raw image tags with optimized Next.js images.
- Cleaned debug logging and React hook warnings.
- Frontend lint now completes with zero errors and zero warnings.

## Admin dashboard

- Completed real API integration for dashboard, products, categories, brands,
  customers, discounts, reviews, settings, media, reports, and logs.
- Removed the obsolete duplicate product-add page.
- Removed development token/debug logging.
- Added lazy-loaded routes to reduce initial JavaScript cost.
- Current production build splits the heavy dashboard/recharts bundle from the
  initial application bundle.

## Deployment and operations

- Added Dockerfiles for backend, storefront, and admin dashboard.
- Added production Docker Compose stack with PostgreSQL, Redis, Gunicorn,
  Celery worker, Celery beat, Next.js, and Nginx.
- Added service health checks and configurable localhost bind ports.
- Added production environment template.
- Added HTTP smoke test script.
- Added Playwright browser smoke tests.
- Added deployment/rollback runbook and release checklist.

## Verified on 2026-09-24

The stabilization branch was verified locally with:

- Django migration drift check: pass
- Django tests: 33/33 pass
- Frontend lint: 0 errors / 0 warnings
- Frontend production build: pass
- Admin npm audit: 0 vulnerabilities
- Admin production build: pass
- Full Docker Compose production stack: healthy
- PostgreSQL + Redis + Backend + Worker + Beat + Storefront + Admin: healthy
- Production HTTP smoke checks: all pass

The isolated local production smoke used non-default host ports so the separate
`uploader` project already bound to port 8000 was not interrupted.

## Before merging/releasing

- GitHub Actions for the final head commit must be green.
- Review production environment values, DNS/TLS, SMS provider credentials,
  payment credentials, storage, and monitoring.
- Record the production database backup/rollback point.
- Run the browser smoke suite against the final production-like stack.
