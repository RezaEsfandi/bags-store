# Store delivery readiness implementation plan

> **For agentic workers:** Use superpowers:executing-plans; execute continuously with regression tests and a final independent review.

**Goal:** Deliver a functional local demonstration of storefront, API and administration with replaceable sample data; live SMS/payment activation is deferred by the owner.

**Architecture:** Preserve Django REST, Next.js and Vite. Keep actual prices and stock authoritative in Django. Gate simulated payment and exposed development OTP by DEBUG plus explicit provider selection. Seed deterministic, labelled sample data without deleting customer or order history.

**Spec:** User's 2026-10-27 audit corrections and clarification: test data is authorized; backend, storefront features and administration must work; SMS and gateway accounts will be purchased later.

## Constraints and decisions

- Work in the user's existing feature branch and IDE workspace; no push or deployment.
- Back up SQLite before local data changes. Never fabricate live credentials or claim a real transaction was tested.
- Sample images reuse the repository's existing editorial assets and are explicitly identified as demonstration images.
- Add reference prices to variants for genuine sale filtering; preserve variant IDs and stock reservations during admin edits.
- Seed shipping at the existing 50,000 toman fallback, editable in administration. Production values remain the owner's responsibility.

## Tasks

- [x] 1. Catalog integrity: regression tests for cheapest purchasable default variant, price equality, descendant categories, actual sale filtering, admin validation and non-destructive variant editing. Implement validated atomic writes, reference prices, cart product metadata and admin controls.
- [x] 2. Development checkout: tests for demo payment success/failure, replay, ownership and production prohibition; development OTP visibility only with console provider. Implement provider gate, frontend demo gateway and OTP hint; preserve real gateway adapter.
- [x] 3. Representative data: idempotent DEBUG-only management command for labelled products/images/variants/shipping/categories/coupon and optional demo admin. Tests for repeat execution and production prohibition. Preserve existing data; remove duplicate public category presentation by reversible consolidation.
- [x] 4. Discovery and SEO: real category links and sale filter; working robots/sitemap excluding private routes, route titles/product metadata, checkout error recovery and price reconciliation. Browser regressions for behavior.
- [x] 5. Operations and dependencies: resilient launcher for invalid inherited DEBUG, hidden services with logs/health checks, sample setup option, fresh dependency audit, production SMS configuration parity and release checks.
- [x] 6. Verify and hand off: full Django suite/migration checks, frontend lint/build, admin build/audit, browser suite and real API complete demo purchase plus authenticated admin routes. Independent code review; fix important findings; record exact remaining live-deployment requirements.

## Review focus

- Editing a previously ordered/reserved variant preserves its identity and reservation.
- Failed or cancelled demo payment never consumes inventory; successful verification consumes it once.
- Demo endpoints, returned OTP and seeding cannot be used when DEBUG=False.
- Category parent filters include descendants without duplicates; displayed cart price equals server variant price.
- Re-running setup does not overwrite edited sample inventory, credentials, products or real operational settings.

## Execution ledger

Baseline: clean feature branch; Django 33/33 and browser 30/30 passed; storefront/admin build passed. Admin audit reports 3 high and 1 moderate. DEBUG inherited as release. Local data has 28 products, no images, 8 without variants and no shipping methods.

Ruling: The user's explicit instruction to complete all audit corrections and subsequent clarification authorize implementation now. Continue within the current feature checkout so changes are immediately reviewable in their IDE.

Task 1-5 complete: regression-first fixes implemented; 63 Django tests pass, migration checks and production-security system checks pass, storefront lint/build and admin build pass. Both npm audits report zero vulnerabilities. Real browser complete demo purchase and multipart admin draft creation/edit passed. Independent review findings resolved (variant identity/validation, interrupted verification, selected-price SQL, sales counters, launcher mode checks). Local startup/reuse and owned-process shutdown were exercised.

Ruling: private local media is served directly to the browser when the configured API host is loopback; Next image optimizer private-IP protection remains enabled. This fixes the observed broken local catalog images.

Final browser run pending: previous run passed37/38; newsletter response timeout was reproduced with failing local image optimizer requests. After correcting local image handling its isolated test and real image/purchase integration passed; full suite is being rerun against standalone production output.

Task 6 complete: 63/63 Django tests and 38/38 browser tests passed, including real local API purchase with inventory finalization and admin multipart draft create/update. Browser suite ran against standalone production output. All 17 authenticated admin routes passed live read-only inspection. Fresh screenshots show no broken catalog images. Startup, repeat startup, and owned-process shutdown were verified; corrected PowerShell JSON array enumeration after observing the shutdown failure. Docker Compose config validation passed; no container launch or live SMS/payment was performed. Delivery guide: DELIVERY_FA.md.
