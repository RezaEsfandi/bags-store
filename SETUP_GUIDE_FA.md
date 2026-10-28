# راه‌اندازی پروژه

این راهنما برای اجرای محلی پروژه روی ویندوز نوشته شده است.

## Backend

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py runserver
```

Backend روی `http://127.0.0.1:8000` اجرا می‌شود. در حالت توسعه دیتابیس پیش‌فرض SQLite است؛ برای PostgreSQL مقدار `DB_ENGINE=postgresql` و تنظیمات `DB_*` را در `.env` قرار دهید.

برای توسعه بدون SMS واقعی:

```env
DEBUG=True
SMS_PROVIDER=console
```

## Frontend

```powershell
cd frontend
npm ci
Copy-Item .env.local.example .env.local
npm run dev
```

```env
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000/api/v1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Frontend روی `http://localhost:3000` اجرا می‌شود.

## Admin Dashboard

```powershell
cd admin-dashboard
npm ci
```

فایل `.env` را بسازید:

```env
VITE_API_URL=http://127.0.0.1:8000/api/v1
```

سپس:

```powershell
npm run dev
```

پنل روی `http://localhost:3002` اجرا می‌شود.

## Celery

برای قابلیت‌های زمان‌بندی‌شده Redis لازم است:

```powershell
cd backend
celery -A config worker -l info
celery -A config beat -l info
```

## تست قبل از commit

```powershell
cd backend
.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
.\.venv\Scripts\python.exe manage.py test

cd ..\frontend
npm run lint
npm run build

cd ..\admin-dashboard
npm audit --audit-level=high
npm run build
```

برای production از دستورات توسعه استفاده نکنید؛ مراحل استقرار در `DEPLOYMENT.md` آمده است.
