# Backend

Django REST API for the e-commerce platform.

## Stack

- Django 4.2.10
- Django REST Framework 3.14
- SimpleJWT
- SQLite for local development by default
- PostgreSQL 15 for production
- Celery + Redis
- ZarinPal payment integration
- Optional S3-compatible media storage

## Active domain apps

- `accounts`: customer/staff authentication, addresses, contact/newsletter/settings
- `products`: catalog, categories, brands, variants, wishlist
- `orders`: cart, coupons, shipping, order lifecycle, stock reservations
- `payments`: payment initiation and verification
- `reviews`: product reviews and moderation

The active models live inside those domain apps. `core/models.py`,
`accounts/otp_authentication.py`, and `products/product_variants.py` are
legacy compatibility references and intentionally contain no duplicate runtime
implementation.

## Local setup

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py runserver
```

Local development uses SQLite unless `DB_ENGINE=postgresql` is configured.

For development without a real SMS provider:

```env
DEBUG=True
SMS_PROVIDER=console
```

## Verification

```powershell
.\.venv\Scripts\python.exe manage.py makemigrations --check --dry-run
.\.venv\Scripts\python.exe manage.py check
.\.venv\Scripts\python.exe manage.py test
```

Production deployment, PostgreSQL, Redis, Celery, health checks, rollback, and
smoke verification are documented in the repository-level
[`DEPLOYMENT.md`](../DEPLOYMENT.md).
