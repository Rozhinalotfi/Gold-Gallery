# Gold Gallery — گالری طلا

A full-stack, Persian (RTL) e-commerce platform for a gold & jewelry gallery.
Prices are computed **live** from the current gold spot price, so every product's
final price updates automatically as the market moves.

The repository is a monorepo with two independent applications:

| App | Path | Stack |
|-----|------|-------|
| **Backend API** | [`gold/`](gold/) | Django 4.2 · Django REST Framework · Channels · Celery |
| **Frontend SPA** | [`front/`](front/) | React 19 · TypeScript · Vite 7 · TanStack Router · Tailwind CSS 4 |

---

## Table of contents

- [Features](#features)
- [Architecture](#architecture)
- [Repository layout](#repository-layout)
- [Prerequisites](#prerequisites)
- [Quick start](#quick-start)
- [Backend setup](#backend-setup-gold)
- [Frontend setup](#frontend-setup-front)
- [Environment variables](#environment-variables)
- [Background services](#background-services-celery--redis--channels)
- [API reference](#api-reference)
- [Testing](#testing)
- [Deployment](#deployment)

---

## Features

**Storefront**
- Fully Persian, right-to-left (RTL) UI with a custom luxury design system.
- Product catalog with categories, per-size inventory, and product detail pages.
- **Live gold pricing** — product prices are derived from the current gold price
  (base price + making wage `%` + profit margin `%`) and pushed to the browser
  over a WebSocket in real time.
- Cart, checkout, and an online payment flow with a payment-result callback page.
- Home page hero showcase / carousel driven by a manageable hero-image feed.

**Accounts**
- Custom user model with **phone + OTP** authentication (SMS via Kavenegar).
- JWT sessions (access/refresh) using `djangorestframework-simplejwt` with token
  blacklisting on logout.
- User profile and multiple saved shipping addresses.
- Audit logging of sensitive account actions.

**Admin panel**
- A dedicated in-app admin (separate from Django admin) for managing products,
  categories, inventory, hero images, and orders.
- Django admin is also available at `/admin/` with branding overrides.

**Platform**
- Rate-limiting middleware, CORS, and security headers.
- Celery + Celery Beat for scheduled gold-price fetching.
- Sentry integration for error monitoring.

---

## Architecture

```
                        ┌─────────────────────────────┐
                        │  Frontend (Vite / React 19)  │
                        │  TanStack Router · Tailwind   │
                        └───────────────┬──────────────┘
                        REST (axios)    │   WebSocket (live gold price)
                                        ▼
┌───────────────────────────────────────────────────────────────────────┐
│                     Backend (Django + DRF + Channels)                   │
│                                                                         │
│  accounts   products   orders   payments   adminpanel   gold_engine     │
│  (OTP/JWT)  (catalog)  (orders) (gateway)  (dashboard)  (price feed)     │
└───────┬───────────────────────────────┬──────────────────┬─────────────┘
        │                               │                  │
        ▼                               ▼                  ▼
   SQLite / Postgres          Redis (channels + celery)   Kavenegar (SMS)
                                        │
                                        ▼
                          Celery worker + Celery Beat
                          (scheduled gold-price updates)
```

- **REST API** is served under `/api/` (see [API reference](#api-reference)).
- **Real-time gold price** is broadcast over Channels at `ws://<host>/ws/gold-price/`.
- **Celery Beat** periodically runs `gold_engine.tasks.fetch_gold_price`, which
  updates the stored `GoldPrice`, recomputes affected product prices, and
  broadcasts the new price to all connected clients.

---

## Repository layout

```
gold-gallery/
├── gold/                 # Django backend
│   ├── goldshop/                # Project config (settings, urls, asgi, wsgi, routing)
│   ├── accounts/                # Custom user, OTP, JWT auth, addresses, audit log
│   ├── products/                # Category, Product, ProductSizeInventory, HeroImage
│   ├── orders/                  # Order & OrderItem
│   ├── payments/                # Payment request / verify
│   ├── adminpanel/              # In-app admin API
│   ├── gold_engine/             # Gold price model, fetch service, Celery task, WS consumer
│   ├── middleware/              # Rate limiting, etc.
│   ├── media/                   # Uploaded product / hero images
│   ├── requirements.txt
│   └── manage.py
│
└── front/                # React frontend
    ├── src/
    │   ├── routes/              # File-based routes (TanStack Router)
    │   │   └── admin/           # Admin panel routes
    │   ├── components/          # UI components (Header, Footer, Logo, ProductCard, …)
    │   ├── api/                 # API client + services
    │   ├── lib/                 # cart, auth, products, helpers
    │   └── hooks/               # custom hooks
    ├── vite.config.ts
    ├── wrangler.jsonc           # Cloudflare deploy config
    └── package.json
```

---

## Prerequisites

- **Python** 3.10+ and `pip`
- **Node.js** 20+ and `npm`
- **Redis** 6+ (required for Celery and WebSocket channel layer)
- A **Kavenegar** account/token if you want real OTP SMS (optional in dev)

---

## Quick start

```bash
# 1. Backend
cd gold
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # then edit values (see below)
python manage.py migrate
python manage.py seed_products   # optional: sample catalog data
python manage.py createsuperuser
python manage.py runserver       # http://localhost:8000

# 2. Frontend (in a second terminal)
cd front
npm install
cp .env.example .env          # defaults point at http://localhost:8000
npm run dev                      # http://localhost:8080
```

> For live gold-price updates you also need Redis running plus a Celery worker
> and Celery Beat — see [Background services](#background-services-celery--redis--channels).

---

## Backend setup (`gold`)

```bash
cd gold
python -m venv venv
source venv/bin/activate         # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Configure environment
cp .env.example .env             # create if missing; see Environment variables

# Database
python manage.py migrate
python manage.py seed_products   # optional sample data
python manage.py createsuperuser

# Run
python manage.py runserver
```

The API is now available at `http://localhost:8000/api/` and the Django admin at
`http://localhost:8000/admin/`.

**Key dependencies** (`requirements.txt`): `django`, `djangorestframework`,
`djangorestframework-simplejwt`, `django-cors-headers`, `django-environ`,
`channels`, `channels-redis`, `celery`, `django-celery-beat`, `psycopg2-binary`,
`kavenegar`, `Pillow`, `sentry-sdk`.

> **Database:** the project defaults to SQLite (`db.sqlite3`) for local
> development. Swap `DATABASES` in `goldshop/settings.py` (and the
> `psycopg2-binary` dependency) to run against PostgreSQL in production.

---

## Frontend setup (`front`)

```bash
cd front
npm install
cp .env.example .env
npm run dev
```

Available scripts:

| Script | Description |
|--------|-------------|
| `npm run dev` | Start the Vite dev server (default port **8080**) |
| `npm run build` | Production build |
| `npm run build:dev` | Build in development mode |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |
| `npm run format` | Format with Prettier |

**Key libraries:** React 19, TanStack Router (file-based routing), Tailwind CSS 4,
Radix UI primitives, `react-hook-form` + `zod`, `axios`, `lucide-react`.
The build is wired for deployment to **Cloudflare** via the `@cloudflare/vite-plugin`
and `wrangler.jsonc`.

---

## Environment variables

### Backend — `gold/.env`

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `SECRET_KEY` | yes (prod) | dev fallback | Django secret key |
| `DEBUG` | no | `False` | Set `True` for local development |
| `ALLOWED_HOSTS` | no | `localhost` | Comma-separated host list |
| `REDIS_URL` | yes* | `redis://localhost:6379/0` | Broker for Celery + Channels layer |
| `KAVEH_NEGAR_TOKEN` | no** | — | Kavenegar API token for OTP SMS |

\* Required for Celery/WebSocket features. &nbsp; \*\* Required only for real SMS OTP.

### Frontend — `front/.env`

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:8000/api` | Base URL of the backend REST API |
| `VITE_WS_URL` | `ws://localhost:8000/ws/gold-price/` | Live gold-price WebSocket URL |

---

## Background services (Celery + Redis + Channels)

Live pricing relies on Redis, a Celery worker, and Celery Beat. Start Redis first,
then from an activated backend virtualenv:

```bash
# Terminal 1 — Celery worker
celery -A goldshop worker -l info

# Terminal 2 — Celery Beat scheduler (runs fetch_gold_price on a schedule)
celery -A goldshop beat -l info
```

The scheduled task `gold_engine.tasks.fetch_gold_price` retrieves the current gold
price, recomputes product prices, and broadcasts the update over the
`ws/gold-price/` WebSocket to any connected browsers.

> To serve WebSockets you must run the app under ASGI (`goldshop.asgi.application`).
> `python manage.py runserver` works for development; use an ASGI server such as
> Daphne or Uvicorn in production.

---

## API reference

All endpoints are prefixed with `/api/`.

### Accounts — `/api/accounts/`
| Method | Path | Description |
|--------|------|-------------|
| POST | `otp/request/` | Request an OTP code (SMS) |
| POST | `otp/verify/` | Verify an OTP code |
| POST | `register/` | Register a new user |
| POST | `login/` | Log in (returns JWT) |
| POST | `logout/` | Log out (blacklists refresh token) |
| GET/PUT | `profile/` | Get / update the current user's profile |
| GET/POST | `addresses/` | List or create shipping addresses |
| DELETE | `addresses/<id>/` | Delete an address |

### Products — `/api/products/`
| Method | Path | Description |
|--------|------|-------------|
| GET | `` | List products |
| GET | `categories/` | List categories |
| GET | `hero/` | Home-page hero feed |
| GET | `<id>/` | Product detail |

### Orders — `/api/orders/`
| Method | Path | Description |
|--------|------|-------------|
| POST | `` | Create an order |
| GET | `list/` | List the current user's orders |
| GET | `<id>/` | Order detail |

### Payments — `/api/payments/`
| Method | Path | Description |
|--------|------|-------------|
| POST | `request/` | Initiate a payment |
| POST | `verify/` | Verify a payment result |

### Auth & admin
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/token/refresh/` | Refresh a JWT access token |
| — | `/api/admin/` | In-app admin panel API (`adminpanel`) |
| — | `/admin/` | Django admin site |

### WebSocket
| Path | Description |
|------|-------------|
| `ws/gold-price/` | Live gold-price broadcast |

---

## Testing

The backend uses **pytest** (see `gold/pytest.ini` and `conftest.py`):

```bash
cd gold
source venv/bin/activate
pytest
```

---

## Deployment

- **Backend:** run under an ASGI server (Daphne/Uvicorn) behind a reverse proxy,
  with Redis, a Celery worker, and Celery Beat as separate processes. Set
  `DEBUG=False`, a strong `SECRET_KEY`, an explicit `ALLOWED_HOSTS`, restrict CORS
  to your production origins, and switch `DATABASES` to PostgreSQL.
- **Frontend:** `npm run build` produces a static bundle; the repo is configured
  for **Cloudflare** deployment via `wrangler.jsonc`. Point `VITE_API_URL` and
  `VITE_WS_URL` at your production backend before building.

---

## License

Proprietary — all rights reserved unless a license file is added to the repository.
