# Cartify E-Commerce Application (React + Django + DRF + MySQL)

Full-stack Cartify e-commerce application built with:

- **Frontend:** React 19 + Vite + React Router + Axios + Tailwind CSS v4 + Material UI Icons + React Toastify
- **Backend:** Django 6 + Django REST Framework (Token Authentication, CORS)
- **Database:** MySQL 8.4 (`cartify_db` via PyMySQL)

## Key Features

- **Authentication & Security:** Admin and Customer portals, customer registration, 6-digit password reset flow, PBKDF2 password hashing, and DRF Token authentication.
- **Catalog, Search, Sort & Stock:** Category filtering, live keyword search, price/rating sorting, stock indicators, and product editing.
- **Wishlist & Customer Reviews:** Save/remove wishlist items, move wishlist items directly to cart, and submit 1–5 star product reviews that recalculate ratings in MySQL.
- **Profile & Saved Addresses:** Customers can edit profile details and manage multiple shipping addresses (`Home`, `Work`, `Other`) with one-click checkout selection.
- **Responsive Portal Footer:** Customer and admin portals now include a role-aware footer with portal-specific navigation, accepted-payment badges, Cartify trust indicators, promo/coupon shortcuts, and a back-to-top action. The content and layout adapt for desktop, tablet, and mobile widths.
- **Tailwind-Enhanced Interface:** Tailwind CSS v4 utility classes work alongside the existing Warm Atelier/Nocturne Espresso custom themes, covering flexible layouts, spacing, typography, dark-mode states, and shared portal components.
- **Checkout, Coupons & 5 Payment Methods:**
  - Promo codes (`CARTIFY10`, `WELCOME15`, `FLAT5`) with GST (5%) and shipping breakdown
  - Payment options: **Credit / Debit Card**, **UPI**, **Net Banking**, **Digital Wallet**, and **Cash on Delivery**
  - Persistent `PaymentTransaction` records with transaction references (`TXN-CARTIFY-...`), atomic stock deduction, and order cancellation with stock restoration and automatic refund status.
- **Admin Dashboard & Analytics:** Real-time MySQL revenue, order counts, payment method breakdown, low-stock alerts, user management, order/payment status controls, and coupon management.

## Setup & Running Locally

### 1. Start MySQL 8.4

```powershell
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe" --datadir="C:\Users\lenovo\AppData\Local\MySQL\Data" --port=3306 --bind-address=127.0.0.1
```

### 2. Backend (Django + DRF)

```powershell
cd backend
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_cartify
python manage.py runserver 127.0.0.1:8000
```

### 3. Frontend (React + Vite)

```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:5173` in your browser.

## Default Seeded Accounts & Promo Codes

- **Admin Portal:** `Admin@gmail.com` / `Admin@123`
- **Customer Portal:** `neerajkumard887@gmail.com` / `Ajstyles@887`
- **Promo Codes:** `CARTIFY10` (10% off), `WELCOME15` (15% off orders $20+), `FLAT5` ($5 off orders $30+)
