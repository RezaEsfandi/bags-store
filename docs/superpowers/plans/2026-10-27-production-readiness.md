# Production Readiness Implementation Plan

> Execute continuously under the user's explicit instruction to complete all code and preparation now; server, domain, SMS and payment credentials will be purchased later. Preserve the current feature checkout and its GitHub history. No public deployment or paid services.

**Goal:** A tested production stack and operational tools that need configuration values, rather than further application changes, once infrastructure is available.

**Architecture:** Extend the existing Docker Compose stack. Add a private API/media gateway and an optional public TLS edge with domain settings; retain loopback application bindings. Use one server-only internal API fetch contract that forwards the public host/protocol on trusted private requests. Production bootstrap, configuration validation, backup/restore and smoke checks must fail clearly and never enable demo OTP/payment in production.

**Independent ownership:**
- Infrastructure: production Compose, Dockerfiles/ignore files, deployment proxy/TLS files, production env example, focused configuration checks. Root coordinates Docker startup and actual stack tests.
- Dependency readiness: backend dependency audit and compatible supported security updates, with Django tests/migrations. No frontend/admin dependency edits unless separately agreed.
- Operations: production scripts and their tests, deployment/delivery documentation, CI integration after agreeing the infrastructure contract.
- Root: server-side fetch fixes/tests, local Docker engine/build/runtime verification, integration review and final commit/push on the already-authorized branch.

## Tasks and verification

- [x] Reproduce internal HTTPS redirect and write a regression before changing server-side fetch behavior. Cover published content, product metadata and sitemap; public media URLs must not leak private backend hostnames.
- [x] Provide production API/media proxy and ready-to-configure TLS edge; preserve backend privacy, upload limits, safe image serving, health checks and persistent volumes. Validate Compose and Nginx/Caddy configuration.
- [x] Audit backend dependencies; move unsupported/vulnerable pins to compatible maintained releases, test and check migrations. Record exact residual findings if any.
- [x] Fix confirmed authentication gaps found during dependency review: cryptographic OTP, persistent guess limit, atomic one-time consumption, inactive-user rejection and shared-cache resend/login limits. Shared cache failure must fail closed with HTTP503 and appear in readiness.
- [x] Provide environment generation/validation, first administrator/default settings bootstrap, deployment command, backups, deliberate restore and production smoke checks. Generated credentials/backups stay ignored and are never printed in chat or committed.
- [x] Start Docker locally if available, then build and exercise an isolated production stack using disposable named project/ports/volumes. Verify migrations, static/media, health, internal SSR under HTTPS settings, staff authentication and guarded unavailable external providers.
- [x] Add/run CI production coverage so it can repeat without purchased services. Retain existing browser/backend coverage and production security checks.
- [x] Review integrated changes, run full required checks and document a concrete later-server checklist consisting only of configuration/infrastructure values. Record and push the verified changes on the already-authorized branch as the final delivery step.

## Constraints and review focus

- Do not weaken TLS verification, enable DEBUG publicly, expose OTP codes, or simulate successful production payments.
- Proxy forwarding headers are trusted only on the private container boundary; public edge must sanitize forwarded headers.
- Uploaded media must remain accessible with DEBUG=False and survive image updates/backups.
- Missing provider credentials must produce an honest unavailable response while browsing and staff management remain functional.
- Do not overwrite existing local env files or existing users; bootstrap is idempotent and does not reset passwords/data.
- Restore and destructive Docker cleanup must target only explicitly selected backups/disposable verification projects.
- Fresh database and persistent upgraded database both require migration/health checks; no forced migration rollback.
- Docker unavailable is a concrete environment condition to investigate, not a reason to claim container verification passed.

## Evidence and rulings

Docker Desktop was started successfully; testing uses only the disposable `site-readiness` project on loopback 18000/13000/13002 and separate persistent volumes. Existing unrelated containers and development data were preserved. Private verification secrets are in ignored `.local/production-readiness.env`.

Real Node fetch ignores an explicit Host header. Ruling: forward `X-Forwarded-Host` only on private server requests, enable Django's forwarded-host handling behind the private gateway, and have the public edge/gateway replace client-supplied forwarding headers. Five real-HTTP Node tests pass; published content, product metadata and sitemap use the single server-only helper.

Docker builds for all application images succeeded on Node24/Python3.11. The isolated PostgreSQL/Redis/Gunicorn/Celery/Next/Nginx stack became healthy and verified staff login, real image upload/public media, static, published SSR banner, product SEO/public media origins, sitemap and repeat migrations with DEBUG=False and secure switches enabled. Missing SMS/payment integrations return503 without outside calls or fabricated success.

Eight live gateway/safety tests passed. The real Caddy TLS harness passed all three HTTPS hosts, certificate-chain/public-SNI validation, mandatory local CA trust, HTTP redirects and forged-header/media checks. Docker cp cannot reliably read tmpfs; the harness now exports only the public CA certificate through docker exec cat, retaining strict TLS validation and exact-container cleanup.

The dependency upgrade moved to supported Django5.2 LTS and audited43 installed distributions /42 requirements-resolved packages with zero known advisories. A disposable copy of the existing SQLite DB upgraded through SimpleJWT0013 with every original table's row count preserved; original DB untouched. Current backend suite has112 passing tests; final rerun follows remaining integration work.

Independent review found inherited Compose environment overrides and incomplete admin-domain CORS/TLS cross-checks. Regression tests failed first, then passed after child environments were made authoritative from the selected file, unrelated COMPOSE_* controls stripped, and domain/origin/edge-port validation completed. Thirteen operations unit tests pass, including compilation of the embedded real-auth test program.

Production browser run revealed development-only preview-origin assumptions and stale publication test fixtures. Preview tests now accept an explicit public storefront origin; rendering mocks supply their own published defaults; successful disposable verification clears its publication fixture before independent browser contracts. The final production browser run passed all 50 applicable cases; the three guarded development-only integration cases also passed separately with the restored local launcher (37.8 seconds).

A later full browser run exposed pre-hydration input loss and an ignored mobile-menu click. A JavaScript-disabled browser regression reproduced enabled controls without handlers. Shared controlled fields/buttons and the menu/search now stay disabled until hydration; the rebuilt image passed the regression and the full production browser suite. Separate mock-based tests now mock the full API instead of resolving reserved production DNS names. Multi-page layout tours retain individual navigation/assertion deadlines with a cumulative budget for up to twelve visits/screenshots.

Real PostgreSQL concurrent OTP claims allowed exactly one success, and separate Python processes shared the Redis auth limit. A controlled outage of only this project's Redis produced API/readiness503 and recovered when Redis restarted. A real backup/restore recovered the original database marker and media bytes and removed post-backup media. No unrelated containers or original development database were removed.

Final local verification: 112 Django tests, migration drift check and pip check passed; 50 production browser cases plus all three real development integration cases passed; 13 operations, five server-fetch and eight gateway/safety tests passed. Full production images built, frontend lint passed, actual TLS/recovery/cache-outage checks passed. Selected verification containers were stopped without deleting volumes or unrelated projects. Development services are healthy. Four delivery commits were pushed to the authorized feature branch.

The first GitHub CI run passed frontend/admin/operations but exposed three payment tests inheriting the local merchant setting. With an explicitly empty merchant in the same Python process, the same three failures reproduced locally. Mocked-gateway stock tests now declare a synthetic merchant fixture; production missing-provider guards stay intact. All 112 backend tests then passed with the external merchant setting empty. The focused test-isolation correction is committed separately and CI rerun on the updated branch.
