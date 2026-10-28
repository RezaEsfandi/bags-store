# 🎉 پروژه آماده است!

> **Historical architecture note**  
> This document was written for the original prototype and may describe files, versions, or flows that are no longer executable. For the current implementation use [README.md](README.md), [DEPLOYMENT.md](DEPLOYMENT.md), the domain app source files, and the automated tests/CI as the source of truth.
>

## ✅ چه چیزهایی ایجاد شد؟

### 🔧 Backend (Django)
- ✅ تنظیمات کامل Django با PostgreSQL
- ✅ 5 اپلیکیشن: accounts, products, orders, payments, reviews
- ✅ 19 مدل با روابط کامل
- ✅ 70+ API endpoint
- ✅ سیستم احراز هویت OTP
- ✅ مدیریت محصولات با variant
- ✅ سیستم سبد خرید و سفارش
- ✅ یکپارچه‌سازی درگاه زرین‌پال
- ✅ سیستم نظرات و امتیازدهی
- ✅ پنل ادمین کامل

### 🎨 Frontend (Next.js)
- ✅ Next.js 14 با App Router
- ✅ TypeScript
- ✅ Tailwind CSS
- ✅ صفحه اصلی با Hero و محصولات ویژه
- ✅ صفحه ورود با OTP
- ✅ کامپوننت‌های Layout (Header, Footer)
- ✅ API Client با Axios
- ✅ State Management با Zustand
- ✅ React Query برای data fetching

## 📂 ساختار پروژه

```
ecommerce-project/
├── backend/
│   ├── config/                 # تنظیمات Django
│   │   ├── settings.py
│   │   ├── urls.py
│   │   ├── wsgi.py
│   │   └── celery.py
│   ├── accounts/              # احراز هویت و کاربران
│   │   ├── models.py          # User, OTP, Address
│   │   ├── views.py
│   │   ├── serializers.py
│   │   └── urls.py
│   ├── products/              # محصولات
│   │   ├── models.py          # Product, Variant, Category
│   │   ├── views.py
│   │   ├── serializers.py
│   │   └── filters.py
│   ├── orders/                # سفارشات
│   │   ├── models.py          # Order, Cart
│   │   └── views.py
│   ├── payments/              # پرداخت
│   │   ├── models.py
│   │   ├── views.py
│   │   └── utils.py           # زرین‌پال
│   ├── reviews/               # نظرات
│   │   ├── models.py
│   │   └── views.py
│   ├── manage.py
│   └── requirements.txt
│
└── frontend/
    ├── src/
    │   ├── app/
    │   │   ├── auth/login/page.tsx
    │   │   ├── layout.tsx
    │   │   ├── page.tsx
    │   │   └── providers.tsx
    │   ├── components/
    │   │   ├── layout/
    │   │   │   ├── Header.tsx
    │   │   │   └── Footer.tsx
    │   │   ├── home/
    │   │   │   ├── Hero.tsx
    │   │   │   ├── Categories.tsx
    │   │   │   ├── FeaturedProducts.tsx
    │   │   │   ├── BestSellers.tsx
    │   │   │   └── NewArrivals.tsx
    │   │   └── product/
    │   │       └── ProductCard.tsx
    │   ├── lib/
    │   │   └── api/
    │   │       ├── client.ts
    │   │       ├── auth.ts
    │   │       └── endpoints.ts
    │   └── store/
    │       ├── authStore.ts
    │       └── cartStore.ts
    ├── package.json
    ├── next.config.js
    └── tailwind.config.js
```

## 🚀 نحوه اجرا

### گام 1: Backend

```bash
cd backend

# نصب پکیج‌ها
pip install -r requirements.txt

# کپی فایل environment
copy .env.example .env

# ویرایش .env و تنظیم دیتابیس
notepad .env

# ساخت دیتابیس
psql -U postgres
CREATE DATABASE ecommerce_db;
\q

# مایگریشن‌ها
python manage.py makemigrations
python manage.py migrate

# ساخت ادمین
python manage.py createsuperuser

# اجرای سرور
python manage.py runserver
```

✅ Backend: `http://localhost:8000`
✅ Admin: `http://localhost:8000/admin`

### گام 2: Frontend

```bash
cd frontend

# نصب پکیج‌ها
npm install

# کپی environment
copy .env.local.example .env.local

# ویرایش .env.local
notepad .env.local

# اجرای سرور
npm run dev
```

✅ Frontend: `http://localhost:3000`

## 📋 چک‌لیست تست

### Backend ✅
- [ ] سرور روی پورت 8000 اجرا شود
- [ ] پنل ادمین با موفقیت باز شود
- [ ] API endpoint ها پاسخ دهند: `http://localhost:8000/api/v1/products/`

### Frontend ✅
- [ ] سرور روی پورت 3000 اجرا شود
- [ ] صفحه اصلی نمایش داده شود
- [ ] صفحه ورود کار کند
- [ ] Header و Footer نمایش داده شوند

## 🔑 فیچرهای کلیدی

### احراز هویت
- ورود با شماره موبایل و OTP
- JWT Token
- حفظ وضعیت لاگین

### محصولات
- لیست محصولات با فیلتر
- جزئیات محصول
- variant ها (سایز، رنگ)
- موجودی انبار

### سبد خرید
- افزودن/حذف محصول
- تغییر تعداد
- محاسبه قیمت کل

### سفارش
- ثبت سفارش
- انتخاب آدرس
- پیگیری سفارش

### پرداخت
- درگاه زرین‌پال
- حالت Sandbox
- تایید پرداخت

### نظرات
- امتیازدهی 1-5 ستاره
- کامنت
- تصویر نظر
- علامت "خرید تایید شده"

## 📚 مستندات

- [Backend README](backend/README.md)
- [Frontend README](frontend/README.md)
- [راهنمای نصب فارسی](SETUP_GUIDE_FA.md)

## ⚙️ تنظیمات Environment

### Backend (.env)
```env
SECRET_KEY=your-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

DB_NAME=ecommerce_db
DB_USER=postgres
DB_PASSWORD=yourpassword

CORS_ALLOWED_ORIGINS=http://localhost:3000

SMS_PROVIDER=kavenegar
KAVENEGAR_API_KEY=your-key

ZARINPAL_MERCHANT_ID=your-merchant-id
ZARINPAL_SANDBOX=True
```

### Frontend (.env.local)
```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

## 🐛 عیب‌یابی

### خطای دیتابیس
```bash
# بررسی PostgreSQL
psql -U postgres

# ساخت مجدد
DROP DATABASE IF EXISTS ecommerce_db;
CREATE DATABASE ecommerce_db;
```

### خطای CORS
در `.env` اطمینان حاصل کنید:
```env
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

### خطای npm
```bash
# پاک کردن cache
npm cache clean --force

# نصب مجدد
rm -rf node_modules package-lock.json
npm install
```

## 📊 آمار پروژه

- **Backend:**
  - 5 اپلیکیشن Django
  - 19 مدل
  - 70+ API endpoint
  - 2000+ خطوط کد

- **Frontend:**
  - 15+ صفحه و کامپوننت
  - TypeScript با type safety
  - Responsive design
  - RTL support

## 🎯 مراحل بعدی

### فاز 1: توسعه پایه (هفته 1-2)
- [ ] صفحات محصولات
- [ ] صفحه جزئیات محصول
- [ ] صفحه سبد خرید
- [ ] صفحه چک‌اوت

### فاز 2: پروفایل کاربر (هفته 3)
- [ ] صفحه پروفایل
- [ ] مدیریت آدرس‌ها
- [ ] لیست سفارشات
- [ ] جزئیات سفارش

### فاز 3: فیچرهای پیشرفته (هفته 4)
- [ ] جستجو
- [ ] فیلترهای پیشرفته
- [ ] مقایسه محصولات
- [ ] لیست علاقه‌مندی‌ها

### فاز 4: بهینه‌سازی (هفته 5-6)
- [ ] SEO optimization
- [ ] Performance optimization
- [ ] تست‌های واحد
- [ ] مستندات کامل

## 🤝 مشارکت

برای مشارکت در پروژه:
1. Fork کنید
2. Branch جدید بسازید
3. تغییرات را commit کنید
4. Pull Request ایجاد کنید

## 📄 لایسنس

MIT License

## 🙏 تشکر

از استفاده از این پروژه متشکریم!

---

**موفق باشید! 🚀**
