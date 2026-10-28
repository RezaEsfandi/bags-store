# Commerce Starter

This checkout includes **LILA (لیلا)**, a Persian RTL handbag storefront connected to the Django catalog, OTP accounts, server carts/wishlists, addresses, orders and verified payments. Run `start-dev.bat` for the complete local stack: storefront 3200, API 8200, admin 3202. Local development uses console OTP and an explicitly labelled demo gateway; live SMS and banking require private provider credentials. See [the Persian implementation/run guide](docs/LILA-IMPLEMENTATION.md), [design system](frontend/DESIGN.md), and [asset provenance](frontend/public/images/lila/ASSETS.md). The foundation instructions below remain available for store generation.

A reusable **single-store** Django/Next.js/React foundation. Each generated project has its own Git history, database, private configuration, media and deployment. This is not a SaaS or multitenant platform.

Start with [the Persian reuse guide](REUSE_FA.md). The original clothing project is preserved separately; `starter-origin.json` records provenance. Historical architecture/delivery documents describe that original implementation, not the current starter handoff.

## Create a store

Run from a clean, committed checkout. Python 3.10+ and Git are required for generation; development uses Python 3.11 and Node 24.

```powershell
python scripts/create_store.py --target ../bags-store --preset bags
# Another independent store with different local ports:
python scripts/create_store.py --target ../another-store --preset generic --port-offset 300
```

Presets: `generic`, `bags`, `kids`. Use `--name "Your store name"` to set initial branding. Existing destinations, dirty source and accidentally tracked private/generated files are rejected. Source must be committed so the recorded revision matches the exported code. Git remotes are not inherited.

The generator creates fresh ignored development environment files and random secrets. It never copies existing environments, customer data, databases, uploads or installed dependencies. Generic/bags use explicit placeholder images; supply your own product photography before real sales.

## Run a project

Open its folder and run `start-dev.bat`. The launcher installs dependencies, migrates the project's own SQLite database, seeds sample products and creates a private demo administrator. The bags preset imports 24 LILA products, local product photos and initial editable storefront content. Repeated seeding preserves edited products, inventory and published content. Console OTP and demo payments are development-only; do not expose this environment publicly.

Ports come from `store-preset.json`: 8100/3100/3102 for generic, 8200/3200/3202 for bags. Assign a different offset for every concurrently running project. The launcher refuses to reuse a backend from another project. Stop launcher-owned services with `powershell -File scripts/stop-dev.ps1`.

## Customize

- Frontend: `frontend/src/`, brand imagery and styling.
- Initial public content: paired backend/frontend defaults, generated from `store-presets/`. Later content changes use the admin panel.
- Products: optional size/color, optional legacy clothing metadata, and up to 32 named descriptive specifications. Variants, rather than descriptive specifications, determine price and stock.
- Shared backends/admin are starting code; domain-specific requirements can still need changes.

## Verify and deploy

```powershell
cd backend
$env:DEBUG='True'
$env:PYTHONUTF8='1'
.venv/Scripts/python.exe manage.py test
.venv/Scripts/python.exe manage.py makemigrations --check --dry-run
cd ..
python -m unittest discover -s scripts -v
cd frontend
npm run lint
node --test tests/*.test.mjs
npm run build
cd ../admin-dashboard
npm run build
```

CI repeats commerce tests on PostgreSQL and checks isolated production deployment, TLS, media and recovery. For production browser tests, set `E2E_STOREFRONT_URL`, `E2E_ADMIN_URL`, `E2E_API_URL`, and `E2E_PUBLIC_STOREFRONT_URL` to this project's URLs. LILA console/demo commerce coverage runs separately with `E2E_SUITE=lila`, `LILA_COMMERCE_E2E=1`, `LILA_URL`, `E2E_ADMIN_URL` and `E2E_API_URL`; see [LILA implementation](docs/LILA-IMPLEMENTATION.md). Historical clothing-theme snapshots are preserved in `e2e/legacy/` with a replacement-coverage map.

See [prelaunch evidence and remaining activation steps](docs/PRELAUNCH-VERIFICATION.md) and the [merchant content worksheet](docs/MERCHANT-CONTENT-WORKSHEET.md). `python manage.py audit_launch --json --strict` from `backend` checks merchant content without changing it.

Use [DEPLOYMENT.md](DEPLOYMENT.md) for private production configuration, purchased providers, TLS, backups and deliberate restore. Production starts without demo inventory and never enables fake successful payments. Local ports do not configure production URLs.

## Maintain the foundation

Commit reusable fixes here, test them and tag releases. Each generated store records its foundation revision in `starter-origin.json`. Existing stores do **not** update automatically; port reviewed fixes with their own regression checks. Never replace a customer's database or customized source with a newer template export.
