# Storefront Frontend

Public storefront for the e-commerce platform.

## Stack

- Next.js 16.3.6
- React 19.2
- TypeScript
- Tailwind CSS
- TanStack Query
- Zustand
- Axios
- Framer Motion
- `next/image` for optimized storefront imagery

## Local setup

```powershell
cd frontend
npm ci
Copy-Item .env.local.example .env.local
npm run dev
```

Default local URLs:

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

The storefront runs at `http://localhost:3000`.

## Verification

```powershell
npm ci
npm audit --audit-level=high
npm run lint
npm run build
```

The release pipeline also starts the production Docker stack and runs Playwright
browser smoke tests against the storefront.

## Image hosts

Remote image hosts are configured in `next.config.js`. API/media hosts should
come from `NEXT_PUBLIC_API_URL`; additional HTTPS image hosts can be supplied
through `NEXT_PUBLIC_IMAGE_HOSTS`.

For complete local setup and production deployment see
[`../README.md`](../README.md), [`../SETUP_GUIDE_FA.md`](../SETUP_GUIDE_FA.md),
and [`../DEPLOYMENT.md`](../DEPLOYMENT.md).
