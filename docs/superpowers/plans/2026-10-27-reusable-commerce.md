# Reusable Commerce Implementation Plan

**Goal:** A reusable standalone commerce source and a generated bags starting project, preserving the existing clothing site.

**Architecture:** Independent sibling Git repositories; current monolithic Django apps and separate Next/React UIs; no SaaS. Nullable variant options with database uniqueness and explicit product specifications; source export generator with presets.

**Execution:** Implement inline under the user's approval to start the proposed approach. Keep changes isolated in the new starter. Record verification and limitations here and in its reuse guide.

## Tasks

- [x] Export the current committed clothing source into `../commerce-starter`, initialize its independent repository and record provenance; preserve original app/data.
- [x] Write failing backend cases for products without child fields, size/color-free and color-only variants, duplicate null combinations, inactive options and order snapshots. Implement optional fields/specifications and update queries/serializers/order snapshots; preserve historical IDs and reservation rules.
- [x] Adapt admin option selectors/specification forms and public purchase selection/specification display for generic products. Keep existing sized/colored variants functional. Verify meaningful UI cases and builds.
- [x] Add generic/bags content/demo presets and a safe `create_store.py` generator. Test refusal to overwrite, dirty/untracked/secret exclusion, preset validation and independent repository/provenance.
- [ ] Run full backend, operations and relevant browser/type/build checks. Generate a real independent `../bags-store`, inspect its preset/configuration, and commit verified source. Provide a short Persian reuse/update guide and original-workspace handoff.

## Review focus

1. Null options must not exclude purchasable variants from price/stock/filter queries.
2. Concurrent/direct ORM writes must not duplicate optionless combinations.
3. Order snapshots must tolerate absent options and preserve prior values.
4. Generator must never copy private env, customer data, uploads, node modules or `.git` metadata.
5. Existing destination/dirty source must fail before writes; snapshots must match recorded base commit.

## Verification and rulings

- Original clothing source remains unchanged; the standalone source was exported from b7809ed with independent history. No environment, SQLite database, uploads or installed dependencies were copied.
- Seven new catalog regressions failed before implementation and passed afterward; three preset/demo tests and four UI contracts cover generic and mixed-null options.
- Full backend suite: 122 tests passed on SQLite and on an owned temporary PostgreSQL instance. Review found nullable outer joins cannot be locked with unrestricted FOR UPDATE; the checkout regression reproduced on PostgreSQL, then passed with an explicit self-row lock. CI now repeats the full suite on PostgreSQL.
- Eighteen stdlib operations/generator tests passed, including overwrite refusal, dirty source, private tracked files, separate Git history, fresh private config and exact provenance. Frontend lint, five HTTP server-request tests, frontend production build and admin build passed.
- Ruling: retain clothing-specific UI contracts using their explicit kids preset, rather than relying on whichever preset is the project default. Generic publication tests explicitly choose manual navigation when testing manual links.
- Ruling: generated bags is a functional starting source with placeholder images; custom bags art direction is not claimed complete. Each project uses independent ports and credentials. Template fixes are not distributed automatically.
