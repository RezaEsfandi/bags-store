# LILA prelaunch readiness implementation plan

> **For agentic workers:** Use bounded parallel implementation for independent domains and verify the integrated result before completion.

**Goal:** Finish the eight prelaunch items authorized by the user without purchasing infrastructure or sending real SMS/payments.

**Architecture:** Extend the existing Django/DRF, Next.js and React admin stack. Keep development fixtures separate from provider-disabled production verification. Manual refunds are bookkeeping after an externally completed refund, never a bank transfer.

**Tech stack:** Django, DRF, PostgreSQL, Redis, Next.js 16, React 19, Playwright, Docker Compose, GitHub Actions.

**Spec:** The user's accepted eight-item prelaunch checklist in this conversation; this document records implementation decisions.

## Global constraints

- Work on existing `feat/lila-storefront`, preserve local data and unrelated applications.
- No real SMS, bank transfer, external publishing or invented business facts.
- Commit completed domains separately; existing user authorization covers pushing this branch.
- Customer returns apply to the entire paid order. Record a reason, review, receipt and manual refund evidence; restock sellable goods once only when explicitly selected, and never refund more than the successful payment.
- Owner keeps all access. Orders, inventory and content staff receive explicit scoped server permissions; staff management is owner-only.
- Real catalog photos, stock, contact details and business policy require merchant input. Provide a fillable preparation kit and accurate readiness report.

## Review focus

- Another account must never read or mutate a return request.
- Repeated receipt/refund calls must not duplicate inventory or accounting effects.
- A staff member must not grant their own access or bypass a hidden menu with a direct API call.
- Product schema must use real variant prices and availability, use IRR correctly, and safely serialize hostile content.
- Production CI must not assume local dev ports, mock provider success or depend on a developer's database.

## Tasks

- [x] CI: execute all Node tests; isolate production and LILA development browser suites with explicit fixtures and URLs. Verify scripts and workflow contracts.
- [x] Deployment: start the available Docker engine if possible, run an isolated production stack, TLS/gateway checks and backup/restore; preserve evidence of environmental blockers.
- [x] Returns: tested owned customer request and admin review/receive/manual-refund lifecycle plus Persian customer/admin UI.
- [x] Staff roles: tested API permission matrix, owner-only staff management and admin route/menu restrictions.
- [x] SEO: safe Product/Offer and BreadcrumbList JSON-LD, correct URLs/currency/stock, canonical aliases and metadata verification.
- [x] Quality: run responsive/keyboard/accessibility/network checks and measure production performance; fix demonstrated issues.
- [x] Content: prepare merchant product/import checklist and editable content worksheet without fabricating product or policy facts.
- [x] Documentation: update API/auth/release documents to current implementation, record test evidence and remaining external activation steps.
- [x] Integration: full backend/Node/tooling tests, migration check, frontend lint/build, admin build, browser tests, review; separate commits and push.

## Execution notes

- Baseline clean at `aea1e72`; prior verification 144 backend, 54 Node, 22 script and 13 LILA browser tests.
- Isolated local Docker stack, gateway/TLS and actual backup/restore passed. C subsequently reached zero free space; final fresh production verification moved to GitHub Actions. Run 40766618041 passed all six jobs, including 170 PostgreSQL tests and recovery, without purchased services.
- Final catalog work adds a twelve-card initial batch, focus on newly loaded products and explicit primary/secondary image priorities. Tests await streamed cards and open later batches before interacting with named products. Code revision 14235a1 passed all six CI jobs in run 40773401432: 170 PostgreSQL tests, 60 Node tests, 19 LILA browser scenarios and 21 production browser scenarios (three development-only skips), plus TLS and recovery. Measured LCP warnings of 88ms and 12ms above the 4000ms lab goal are recorded with the complete report rather than hidden by a green advisory step.
- The local Turbopack process retained an ENOSPC panic. Automatic approval review rejected its restart, cache deletion and starting a D-copy server; none was bypassed. Build artifacts use D and full browser verification uses CI.
- Parallel ownership: returns agent owns return models/API/UI; RBAC agent owns permissions/staff/admin shell; CI agent owns workflows and test orchestration; root owns SEO/quality/content/docs and integration.
