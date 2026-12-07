# Cartify Full-Stack E-Commerce — Complete Project Memory & Run Guide

This document is a complete reference for the **Cartify** full-stack e-commerce web application—covering how to start and run it, every implemented feature, the full tech stack, database models, API endpoints, performance optimizations, and default credentials.

---

## 1. Technologies Used

### Frontend
- **React (`^19.3.1`)** & **React DOM (`^19.3.1`)** — Component-based UI with hooks, `React.lazy` + `Suspense` route splitting, `React.memo`, and `useMemo` / `useCallback`.
- **Vite (`^8.3.6`)** — Fast dev server (`http://127.0.0.1:5174`), `/api` proxy to Django (`http://127.0.0.1:8000`), dependency pre-bundling, and Rolldown chunk splitting (`vendor-react`, `vendor-mui`, `vendor-ui`).
- **React Router (`^8.5.1`)** — Client-side routing and role-guarded Admin (`/adminportal/*`) and Customer (`/usersportal/*`) portals.
- **Axios (`^1.21.1`)** — Centralized API client (`frontend/src/api/client.js`) with automatic `Authorization: Token <token>` injection and `8000ms` timeout.
- **Material UI (`@mui/material ^9.6.0`, `@mui/icons-material ^9.6.0`, `@emotion/react`, `@emotion/styled`)** — Crisp UI icons across navigation, wishlist, ViewMore, checkout, and admin actions.
- **React Toastify (`^11.2.0`)** — Bottom-right toast notifications synced automatically with Light/Dark theme.
- **Tailwind CSS v4 (`tailwindcss ^4.3.5` + `@tailwindcss/vite ^4.3.5`) + Custom CSS (`frontend/src/index.css`, `App.css`, `theme.css`)** — The `@tailwindcss/vite` plugin enables utility classes while `index.css` imports Tailwind plus both existing custom stylesheets as the components layer. Shared Tailwind theme tokens preserve the **"Warm Atelier & Espresso Craft"** (Light) and **"Nocturne Espresso"** (Dark) themes using Google Fonts (**Fraunces** display serif + **Plus Jakarta Sans** UI sans-serif) and CSS animations (`prefers-reduced-motion` aware).
- **Global Portal Footer (`frontend/src/components/Footer.jsx` + `frontend/src/theme.css`)** — A role-aware footer mounted by `App.jsx` for authenticated Customer and Admin routes, with distinct navigation, payment badges, trust indicators, promo/coupon links, back-to-top behavior, and responsive mobile/tablet layouts.
- **ESLint (`^10.14.0`)** — Code quality and React Hooks linting.

### Backend
- **Python (`3.15.2`)**
- **Django (`6.1.3`)** — Web framework, ORM, migrations, PBKDF2 password hashing, `GZipMiddleware`, `LocMemCache`, and signals.
- **Django REST Framework (`3.18.3`)** — RESTful `ModelViewSet`s, `@api_view`s, serializers, custom permissions (`IsAdminRole`), and DRF `TokenAuthentication`.
- **django-cors-headers (`4.9.0`)** — Cross-origin support for Vite dev ports (`5173`, `5174`, `5175`, `3000`).
- **python-dotenv (`1.2.4`)** — Environment configuration via `backend/.env`.

### Database & Driver
- **MySQL Server (`8.4.9`, Oracle.MySQL)** — Relational database `cartify_db` (`utf8mb4` / `utf8mb4_unicode_ci`) running on `127.0.0.1:3306` with data directory `C:\Users\lenovo\AppData\Local\MySQL\Data`.
- **PyMySQL (`1.2.4`)** + **cryptography (`51.0.1`)** — Pure-Python MySQL driver registered via `pymysql.install_as_MySQLdb()` in `backend/cartify_backend/__init__.py` with `CONN_MAX_AGE = 60` and `CONN_HEALTH_CHECKS = True`.

---

## 2. Project Folder Structure

```text
Cartify_Ecommerce_app/
├── backend/
│   ├── cartify_backend/
│   │   ├── __init__.py                  # Registers PyMySQL as MySQLdb
│   │   ├── settings.py                  # MySQL, DRF Token Auth, LocMemCache, GZip, CORS
│   │   ├── urls.py                      # Mounts /admin/ and /api/
│   │   ├── asgi.py
│   │   └── wsgi.py
│   ├── store/
│   │   ├── management/commands/
│   │   │   └── seed_cartify.py          # Seeds Admin, Users, 19 Products, Coupons, Address & Cart
│   │   ├── migrations/                  # 0001_initial, 0002_..., 0003_... (10 MySQL B-tree indexes)
│   │   ├── admin.py                     # Django admin registrations
│   │   ├── apps.py                      # Connects Django signals for O(1) cache invalidation
│   │   ├── cache_utils.py               # Version-key cache helpers (get_cache_version / bump_cache_version)
│   │   ├── models.py                    # 10 MySQL models
│   │   ├── permissions.py               # IsAdminRole permission
│   │   ├── pricing.py                   # Coupon, GST (5%), Shipping, and 5-method Payment validation
│   │   ├── serializers.py               # DRF serializers
│   │   ├── tests.py                     # 6 end-to-end MySQL API test suites
│   │   ├── urls.py                      # API routes & DefaultRouter
│   │   └── views.py                     # DRF ViewSets, auth, checkout, analytics
│   ├── .env                             # Active local DB/Django environment variables
│   ├── .env.example                     # Env template
│   ├── manage.py
│   └── requirements.txt
├── frontend/
│   ├── index.html                       # Fraunces & Plus Jakarta Sans Google Fonts
│   ├── package.json
│   ├── vite.config.js                   # Port 5174, /api proxy, Tailwind v4 plugin, optimizeDeps, manualChunks
│   └── src/
│       ├── api/
│       │   ├── client.js                # Axios client + Token interceptor
│       │   └── productCache.js          # 30s TTL in-memory catalog cache & request deduplication
│       ├── context/
│       │   ├── AuthContext.jsx / authContext.js
│       │   └── ThemeContext.jsx / themeContext.js
│       ├── components/
│       │   ├── Admin/                   # AdminPortal, AdminNavbar, Adminlogin, AddProduct, Users, AddUsers
│       │   ├── User/                    # Usersportal, UserNavbar, Navbar, Userlogin, Carts
│       │   ├── Footer.jsx               # Role-aware global portal footer
│       │   ├── Home.jsx                 # Customer welcome + Admin live MySQL analytics dashboard
│       │   ├── Landingpage.jsx          # Split editorial Login/Sign-Up screen
│       │   ├── Pagenotfound.jsx
│       │   ├── Product.jsx              # Search, sort, category filter, wishlist toggle, stock pills
│       │   └── ThemeToggle.jsx          # Dark / Light mode pill toggle
│       ├── pages/
│       │   ├── About.jsx
│       │   ├── AdminCoupons.jsx         # Admin promo code management
│       │   ├── ForgotPassword.jsx       # 2-step 6-digit password reset
│       │   ├── Orders.jsx               # Order history, payment receipts, cancel/status updates
│       │   ├── Profile.jsx              # Edit user profile + manage saved delivery addresses
│       │   ├── ViewMore.jsx             # Product details, qty stepper, wishlist, edit/delete, reviews
│       │   └── Wishlist.jsx             # Saved items + Move to Cart
│       ├── App.jsx                      # ProtectedRoute, Footer, & lazy-loaded portals
│       ├── index.css                    # Tailwind CSS v4 entry, @theme tokens, & @layer components
│       ├── App.css                      # Layout & responsive breakpoints
│       ├── theme.css                    # Warm Atelier Light + Nocturne Espresso Dark, app shell & footer
│       └── main.jsx
├── README.md
└── PROJECT_GUIDE.md                     # This file
```

---

## 3. How to Run the Application (Windows PowerShell)

> **Important Note on PowerShell:** If running `npm` directly is blocked by PowerShell script execution policy (`npm.ps1 cannot be loaded`), always use **`npm.cmd`**.

### Step 1: Start MySQL 8.4 Server (Terminal 1)
Check if MySQL is already listening on port `3306`; if not, start it:
```powershell
& "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysqld.exe" --datadir="C:\Users\lenovo\AppData\Local\MySQL\Data" --port=3306 --bind-address=127.0.0.1 --console
```

### Step 2: Start Django + DRF Backend (Terminal 2)
```powershell
cd c:\Users\lenovo\Downloads\Cartify_Ecommerce_app\backend
python manage.py runserver 127.0.0.1:8000
```
*(First-time setup or after model changes:)*
```powershell
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_cartify
```

### Step 3: Start React + Vite Frontend (Terminal 3)
```powershell
cd c:\Users\lenovo\Downloads\Cartify_Ecommerce_app\frontend
npm.cmd run dev
```

### Step 4: Open in Browser
- **Storefront & Login:** `http://127.0.0.1:5174/`
- **Backend Health Check:** `http://127.0.0.1:8000/api/health/` (returns `{"status": "ok", "database": "mysql"}`)
- **Django Admin Panel:** `http://127.0.0.1:8000/admin/`

---

## 4. Default Seeded Accounts & Promo Codes

| Role / Type | Email / Code | Password / Rule | Notes |
|---|---|---|---|
| **Admin** | `Admin@gmail.com` | `Admin@123` | Full catalog, user, order & coupon access |
| **Customer 1** | `neerajkumard887@gmail.com` | `Ajstyles@887` | Pre-seeded with 2 cart items & 1 default address |
| **Customer 2** | `kiran2004@gmail.com` | `Ajstyles@8` | Seeded customer account |
| **Customer 3** | `krishna@gmail.com` | `Ajstyles@8` | Seeded customer account |
| **Promo Code** | `CARTIFY10` | 10% off (no minimum) | Active in MySQL |
| **Promo Code** | `WELCOME15` | 15% off ($20+ USD base) | Active in MySQL |
| **Promo Code** | `FLAT5` | $5 off ($30+ USD base) | Active in MySQL |

*(Currency conversion in UI uses `1 USD = ₹92.65 INR`.)*

---

## 5. Complete List of Features

### Authentication, Security & Account Management
- **Role-Protected Portals:** `Admin` and `Customer` login tabs with DRF `TokenAuthentication` and PBKDF2 password hashing in MySQL.
- **Customer Sign Up:** Public registration directly from the User login tab (`POST /api/auth/register/`).
- **2-Step Forgot Password (`/forget`):** Generates a 15-minute 6-digit verification code stored in `PasswordResetCode` (returned in `DEBUG` mode for local testing without SMTP) and resets the password cleanly.
- **Customer Profile & Saved Addresses (`/usersportal/profile`):** Update personal details (`firstname`, `surname`, `phone`, `dob`, `place`) and manage multiple shipping addresses (`Home`, `Work`, `Other`) with default address selection.

### Storefront & Shopping Experience (`/usersportal/*`)
- **Responsive Navigation & Theme Toggle:** Sticky Espresso navbar with mobile hamburger drawer (`<= 960px`), **Dark / Light Mode** toggle persisted in `localStorage` (`cartify_theme`) + system preference fallback.
- **Tailwind v4 Utility Layer:** Components combine existing semantic CSS classes with Tailwind utilities for flex/grid layouts, sizing, spacing, typography, borders, and dark-mode variants. `frontend/src/index.css` imports Tailwind and preserves `App.css`/`theme.css` in the components layer, while `frontend/src/App.jsx` serves as the shared light/dark app shell.
- **Portal Footer:** `Footer.jsx` is rendered inside the global app shell on authenticated Customer and Admin routes. The Customer footer links to the catalog, wishlist, cart, orders, profile, addresses, and About page; it also shows secure-checkout/free-shipping badges, five payment methods, and the `CARTIFY10` promotion shortcut.
- **Product Catalog (`/usersportal/products`):**
  - Category filter pills (`All`, `Men's Clothing`, `Jewellery`, `Electronics`, `Women's Clothing`).
  - Instant keyword search (`title`, `description`, `category`) and sorting (`Featured`, `Price: Low to High`, `Price: High to Low`, `Top Rated`).
  - Live inventory stock badges (`In stock`, `Only X left`, `Out of stock`) and 1-click Wishlist heart toggle.
- **Product Detail Page (`/usersportal/viewmore/:id`):**
  - Responsive 2-column showcase with quantity stepper (`1..stock`), **Add to Cart**, **Save to Wishlist**, and **Customer Reviews & Ratings** (1–5 stars + comment, automatically recalculating product rating average & count in MySQL).
- **Wishlist (`/usersportal/wishlist`):** View saved products, remove items, or click **Move to Cart**.
- **Shopping Cart & Multi-Method Checkout (`/usersportal/carts`):**
  - Update item quantities (capped by live stock), remove items, apply promo coupons (`CARTIFY10`, `WELCOME15`, `FLAT5`), and view full breakdown: **Subtotal**, **Discount**, **GST (5%)**, **Shipping** (free at `$50+` USD base, else `$4`), and **Grand Total**.
  - Select from saved delivery addresses or enter a custom address.
  - **5 Payment Options** (validated on the Django backend without storing sensitive CVV/full card numbers):
    1. **Credit / Debit Card** (cardholder name, 13–19 digit card check storing only last 4 digits, `MM/YY` expiry, CVV)
    2. **UPI** (Google Pay / PhonePe / Paytm / BHIM + UPI ID validation)
    3. **Net Banking** (HDFC, ICICI, SBI, Axis, Kotak)
    4. **Digital Wallet** (Cartify Pay, Amazon Pay, Paytm Wallet)
    5. **Cash on Delivery** (optional delivery instructions)
- **Order History & Cancellations (`/usersportal/orders`):**
  - View itemized orders, pricing breakdown, and `PaymentTransaction` receipt (`TXN-CARTIFY-...`, provider, status: `Paid`, `Pending COD`, `Refunded`).
  - Cancel `pending` or `confirmed` orders (`POST /api/orders/<id>/cancel/`), which atomically restores `Product.stock` and marks paid transactions `refunded`.

### Admin Portal (`/adminportal/*`)
- **Live MySQL Analytics Dashboard (`/adminportal/`):** Real-time KPI cards (`Total Revenue`, `Total Orders`, `Customers`, `Catalog Products`, `Active Coupons`), payment breakdown by method/status, and low-stock alerts (`stock <= 5`).
- **Role-Aware Admin Footer:** The global footer switches to the Admin theme and links to the dashboard, catalog, product/user creation, orders, and coupons; it includes payment-gateway badges and a direct coupon-management shortcut.
- **Catalog Management (`/adminportal/products`, `/addproducts`, `/editproduct/:id`, `/viewmore/:id`):** Create, edit, and delete products (including `stock`, pricing, category, rating, and image URL).
- **User Management (`/adminportal/users`, `/addusers`):** View registered customers, add new users, and delete users safely (self-deletion blocked).
- **Order & Payment Management (`/adminportal/orders`):** Update order lifecycle status (`pending`, `confirmed`, `shipped`, `delivered`, `cancelled`) and payment status (`paid`, `pending_cod`, `refunded`); delivering a COD order auto-marks payment as `paid`, and cancelling restores stock.
- **Promo Coupon Management (`/adminportal/coupons`):** Create percentage or fixed-discount coupons, set minimum order thresholds, pause/activate, or delete coupons.

---

## 6. Database Models & REST API Endpoints

### MySQL Tables (`store/models.py`)
`User`, `Address`, `Product`, `Review`, `WishlistItem`, `CartItem`, `Coupon`, `Order`, `PaymentTransaction`, `OrderItem`, `PasswordResetCode`.

### API Endpoints (`/api/`)
- `GET /api/health/` — MySQL health check
- `POST /api/auth/login/` | `POST /api/auth/register/` | `POST /api/auth/logout/`
- `GET, PATCH /api/auth/me/` — Current user profile
- `POST /api/auth/forgot-password/` | `POST /api/auth/reset-password/`
- `GET, POST /api/products/` | `GET, PATCH, DELETE /api/products/<id>/`
- `GET, POST /api/products/<id>/reviews/`
- `GET, POST /api/wishlist/` | `DELETE /api/wishlist/<id>/` | `POST /api/wishlist/<id>/move-to-cart/`
- `GET, POST /api/addresses/` | `PATCH, DELETE /api/addresses/<id>/`
- `GET, POST /api/carts/` | `PATCH, DELETE /api/carts/<id>/`
- `GET, POST /api/coupons/` | `PATCH, DELETE /api/coupons/<id>/` | `POST /api/coupons/validate/`
- `GET, POST /api/orders/` | `PATCH /api/orders/<id>/` | `POST /api/orders/<id>/cancel/`
- `GET, POST /api/users/` | `DELETE /api/users/<id>/` *(Admin only)*
- `GET /api/admin/stats/` *(Admin only)*

---

## 7. Performance & Time Complexity Optimizations

- **MySQL Pooling & Indexing:** `CONN_MAX_AGE = 60` persistent DB connections + 10 B-tree indexes across `Product`, `Order`, `PaymentTransaction`, `Review`, `Coupon`, and `User` (`O(log N)` indexed lookups/sorts).
- **O(1) Version-Keyed Caching + Signals:** Django `LocMemCache` caches `/api/products/`, `/api/coupons/`, and `/api/admin/stats/`, automatically invalidated in `O(1)` via `bump_cache_version()` on `post_save`/`post_delete` signals.
- **Batched SQL Stock Updates:** Checkout and order cancellation use `Product.objects.bulk_update(..., ["stock"])` (`O(1)` DB round-trip instead of per-item update loops).
- **Frontend Bundle & Data Complexity:**
  - `React.lazy` + `Suspense` route splitting + Vite `manualChunks` (`index` entry JS ~`12.4 kB`, gzip ~`4.5 kB`).
  - `productCache.js` 30s TTL cache + in-flight deduplication; `useMemo` instant category/search/sort filtering; `Set` (`O(1)`) for wishlist IDs; `Map` (`O(1)`) for saved addresses and promo coupons; `React.memo` on `ProductCard` and `OrderCard`.

---

## 8. Verification & Build Commands

```powershell
# Run Django REST + MySQL unit & integration tests (6 tests)
cd c:\Users\lenovo\Downloads\Cartify_Ecommerce_app\backend
python manage.py test store -v 2

# Lint & build React frontend production bundle
cd c:\Users\lenovo\Downloads\Cartify_Ecommerce_app\frontend
npm.cmd run lint
npm.cmd run build
```
