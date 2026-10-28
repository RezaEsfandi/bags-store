# LILA prelaunch verification — 2026-10-29

Scope: the eight preparation items authorized before buying hosting, domain or provider accounts. No public deployment, real SMS or bank transfer has been performed.

## Implemented

- Full-order return requests, review, confirmed receipt and manual refund evidence. Receipt defaults to no inventory increase; explicitly accepted sellable goods restock once. Damaged goods can be refunded without returning them to sellable inventory. Fulfillment freezes after approval. Customer payloads exclude internal evidence; payment verification and refunds use consistent locks.
- Combined orders/inventory/content roles with server permissions, owner-only staff creation/reset/disable, current session roles and guarded navigation/deep links. Existing non-superuser staff need explicit groups.
- Product/Offer and breadcrumb JSON-LD, actual variant prices converted to ISO IRR, safe script serialization, merchant SEO title/description and canonical legacy redirects.
- All frontend Node tests in CI, separate production and explicitly opted-in console/demo browser jobs, secure Docker build context. Retired clothing-theme tests are preserved with replacement coverage in `e2e/legacy/README.md`.
- Search input label/focus, contrast corrections, no initial faded card text, reduced animation JavaScript, optimized editorial images, a reserved catalog loading height, twelve-card batches and keyboard focus on newly loaded products. Query-budget tests prevent per-card database queries.
- Read-only `audit_launch --json [--strict]`, Persian merchant worksheet and CSV preparation header. These prepare data entry; they do not invent merchant stock, photos or policies.

## Verified evidence

Final code revision `14235a1` passed all six jobs in [GitHub Actions run 40773401432](https://github.com/RezaEsfandi/bags-store/actions/runs/40773401432), including fresh production images, HTTPS, browser contracts and actual recovery. The documentation-only closure follows this verified code revision with `[skip ci]`; it changes no runtime source. Performance warnings below remain advisory and are not described as passing budgets.

- Backend: 170 tests; SQLite passes with two PostgreSQL-only concurrency skips. PostgreSQL runs all 170, including competing receipts/refunds.
- All 60 frontend Node tests passed; lint, TypeScript and production build passed.
- Admin production build passed. Actual staff creation/login, scoped APIs/deep links, revocation and no-role access checks passed.
- All 19 LILA scenarios pass against the built frontend. Production browser contracts: 21 pass, three explicit development-only cases skip by design.
- Automated accessibility: seven routes at 1440 and 390px, with no serious/critical WCAG 2 A/AA or 2.1 AA violations; keyboard search, safe SEO and OTP service failure checks passed. This is automated coverage, not a claim of complete human accessibility certification.
- 25 operational script tests passed on Windows; four platform-specific launcher tests skip on Linux. Eight gateway security tests passed against the selected Compose project.
- Actual Caddy HTTPS with an exported private test CA passed for storefront/admin/API, redirects, forwarded headers and media URLs. No purchased domain was needed.
- Actual PostgreSQL database + uploaded-media backup/restore passed: the original marker/media returned and post-backup media disappeared. Private backup retained under ignored `.local/verification-backups/`.

Selected local disposable Compose project: `site-verify-lila-prelaunch`, ports 13300/13302/18300. CI creates a separate disposable project/database. Other Docker projects were preserved. Production builds use bounded Webpack memory and two page workers. CI also checks dependency audits, migration drift, Django checks and deployment settings. Independent bounded review found no important outstanding issue in receipt/refund, roles or catalog batching; CI verifies the final source.

## Performance measurements

Run against a production build:

```powershell
node scripts/measure-storefront.mjs --url http://localhost:3201 --output .local/quality/performance.json
```

The script records LCP, CLS, long-task blocking, transferred bytes, image failures and response status under a cold-cache 390×844 Chromium profile, 4× CPU slowdown and 1.6 Mbps / 150 ms latency. Budgets: LCP 4 seconds, CLS 0.1, blocking 600ms and 2.5MB. It exits nonzero when budgets fail. Lab results depend on competing local workloads; final measurements must not be presented as field performance or a Lighthouse score.

Initial runs exposed catalog loading layout shift, too much animation code and repeated category/image queries. Before the final batching/image-priority changes, CI measured `/shop` LCP at 4968ms with 313ms blocking. Final artifact timestamp: `2026-10-28T21:39:51.511Z`:

| Route | LCP (ms) | CLS | Long-task blocking (ms) | Transfer (MB) |
| --- | ---: | ---: | ---: | ---: |
| `/` | 1200 | 0.00308 | 197 | 0.958 |
| `/shop` | 4088 | 0.00053 | 150 | 1.484 |
| `/shop/rose` | 4012 | 0.00175 | 147 | 0.933 |

All three return HTTP 200 without broken images. Two LCP budgets remain exceeded by 88ms and 12ms; other budgets pass. The measured image requests use a loopback API, where images deliberately bypass the optimizer's private-address restriction. Public API hosts use the configured image optimizer; their actual performance must be measured after deployment with real photos. This does not establish that the remaining lab warnings will disappear on a real host.

CI's measurement step is advisory: inspect the `lila-mobile-performance` artifact rather than interpreting a green workflow as proof that every budget passed. The blocking value sums long tasks above 50ms during the observation window; it is not a Lighthouse TBT score. The report also records the actual LCP target and slow resources.

## Local resource limits

The C drive reached zero free space during Docker compilation. Remaining full Docker build, HTTPS and recovery verification moved to GitHub Actions, so those checks no longer required local free space or purchased services. A task-owned build copy on D passed a local catalog-batch build; the final source revision is verified in CI. The production CLI now checks 10GiB before a fresh local build; `verify-stack --skip-build` verifies existing selected images without rebuilding them.

The previous local Turbopack process retained an ENOSPC panic and returns HTTP 500. Automatic approval review rejected restarting it (`blocked by policy`), so local restart was not performed. Stop and then start the project launcher before using the local development storefront:

```powershell
powershell -File scripts/stop-dev.ps1
.\start-dev.bat
```

Cache deletion and launching the D-copy server were also rejected and were not bypassed. Local execution limits are separate from the CI build/test results.

## Merchant and external limits

The current 30 public products are demonstration data. The audit identifies sample markers and missing fields without changing inventory or the database. Contact details and business policies require merchant input. The CSV is a preparation template, not an importer.

Refund recording is bookkeeping for an externally completed full refund. Partial returns and automatic gateway refunds are not implemented. Real OTP delivery, real payments, final DNS/HTTPS, real catalog verification and off-machine backup storage remain activation work after accounts and merchant facts are supplied.
