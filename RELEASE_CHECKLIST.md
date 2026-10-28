# Release Checklist

Use this checklist for merges to `main` and production releases.

Current LILA evidence: [PRELAUNCH-VERIFICATION.md](docs/PRELAUNCH-VERIFICATION.md). This is a release checklist, not a claim that paid integrations or business content are already supplied.

## Before buying services

- [x] Full-order returns and manual refund evidence; duplicate receipt/refund protection.
- [x] Server-enforced orders/inventory/content roles and owner-only staff management.
- [x] Product and breadcrumb schema; real variant prices in IRR, canonical redirects.
- [x] Responsive, keyboard and automated accessibility checks on public shopping pages.
- [x] Merchant preparation worksheet, header-only CSV template and read-only strict content audit.
- [x] Local production stack, API gateway security, private-CA HTTPS and actual database/media recovery verified.
- [x] Final code revision's production and development browser suites pass.
- [x] Mobile performance lab budgets reviewed and unresolved limits recorded (LCP 4088/4012ms against 4000ms).
- [x] Final code revision's CI is green on GitHub; documentation-only closure changes no runtime code.

## Requires merchant information or purchased services

- [ ] Replace or verify all sample products, color photos, prices, stock and measurements.
- [ ] Publish confirmed contact details, shipping, returns and privacy content; `audit_launch --strict` passes.
- [ ] Supply deployment destination/domain; activate real DNS and HTTPS.
- [ ] Configure real SMS provider and perform an actual OTP delivery test.
- [ ] Configure payment account and verify actual payment/callback/retry on the final domain.
- [ ] Record external backup destination and final production recovery procedure.

## Final release gate

Re-run this gate for the actual release after production values and real merchant content are supplied.

- [ ] Branch is up to date with `main`
- [ ] No uncommitted files
- [ ] No debug/test-only public routes
- [ ] No hardcoded production credentials or API hosts
- [ ] Django migration drift check passes
- [ ] Django deploy check passes
- [ ] Backend tests pass
- [ ] Frontend lint and build pass
- [ ] Admin dependency audit and build pass
- [ ] Docker images build
- [ ] Full production Compose stack becomes healthy
- [ ] HTTP smoke checks pass
- [ ] Playwright browser smoke checks pass
- [ ] Production env values reviewed
- [ ] Database backup/rollback point recorded
- [ ] Reverse proxy and TLS configuration reviewed
- [ ] Live SMS/payment credentials are enabled only when intended
