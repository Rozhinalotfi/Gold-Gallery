# Gold Gallery — گالری طلا (frontend)

This is the web storefront for Gold Gallery, a Persian gold & jewelry shop.
It's a single-page React app that talks to the Django REST API in
[`../gold`](../gold). Everything here is right-to-left and in
Farsi by default.

If you just want to see it running, jump to [Getting started](#getting-started).

## What it does

- A full RTL Persian interface, typeset with **Vazirmatn** for Farsi/Arabic and
  **Cormorant Garamond** for the Latin bits. Both fonts are bundled locally in
  `src/assets/fonts`, so there are no external font requests.
- An editorial-style catalog: home page with a hero showcase, collection pages
  by category, and individual product pages.
- A cart that lives in a slide-out drawer and survives page reloads.
- Phone-based accounts — you can register and log in with a phone number and a
  one-time code (OTP), or with phone + password. Once you're in there's an
  account area with your profile, saved addresses, and past orders.
- A checkout flow that collects your details, lets you pick a saved address,
  and hands off to the payment step. After paying you land back on a callback
  page that shows how it went.
- A separate admin panel (under `/admin`) for managing products, categories,
  inventory, hero images, and orders. It keeps its own login and tokens, apart
  from the shopper-facing auth.

## Tech

- **React 19** + **TypeScript**
- **Vite 7** for the dev server and build
- **TanStack Router** for file-based routing and **TanStack Query** for data
  fetching/caching
- **Tailwind CSS v4** for styling
- **axios** for API calls (JWT access/refresh tokens kept in `localStorage`)
- **react-hook-form** + **zod** for forms and validation
- **Radix UI** primitives, **lucide-react** icons, and **sonner** for toasts

There's no separate backend service inside this folder — the app is purely a
client for the Django API.

## Getting started

You'll need Node 20+ and the backend running (see the backend README). Then:

```bash
npm install
cp .env.example .env      # adjust if your API isn't on localhost:8000
npm run dev
```

That starts the dev server on http://localhost:8080. By default it expects the
API at `http://localhost:8000/api`, which is where the Django dev server runs.

### Environment

Two variables, both already filled in for local work in `.env.example`:

| Variable       | Default                                | What it's for                        |
|----------------|----------------------------------------|--------------------------------------|
| `VITE_API_URL` | `http://localhost:8000/api`            | Base URL of the backend REST API     |
| `VITE_WS_URL`  | `ws://localhost:8000/ws/gold-price/`   | Live gold-price WebSocket (backend)  |

When you deploy, point these at your production backend before building.

### Scripts

| Command             | What it does                          |
|---------------------|---------------------------------------|
| `npm run dev`       | Start the dev server (port 8080)      |
| `npm run build`     | Production build                      |
| `npm run build:dev` | Build with development settings       |
| `npm run preview`   | Serve the built output locally        |
| `npm run lint`      | Run ESLint                            |
| `npm run format`    | Format everything with Prettier       |

## How it's laid out

```
src/
  routes/                    # File-based routes (TanStack Router)
    index.tsx                # Home page
    collections.*.tsx        # Catalog + per-category listings
    products.$productId.tsx  # Product detail
    auth.tsx                 # Phone + OTP + password sign-in / register
    checkout.tsx             # Checkout
    checkout.callback.tsx    # Payment return handler
    _authenticated/
      account.tsx            # Profile, addresses, orders
    admin/                   # Admin panel (own login + routes)
  components/                # Header, Footer, Logo, ProductCard, CartDrawer, …
  api/
    axios.ts                 # axios instance + JWT handling
    services.ts              # Shopper API calls (auth, products, orders, …)
    admin.ts                 # Admin API calls + types
  lib/
    auth.tsx                 # Auth context / session
    cart.tsx                 # Cart context + persistence
    phone.ts                 # Iranian phone number normalisation
    products.ts              # Product helpers
  hooks/                     # Small reusable hooks (carousel, scroll-lock, …)
  assets/                    # Images and the bundled fonts
```

## Talking to the API

All requests go through the axios instance in `src/api/axios.ts`, which attaches
the JWT access token and refreshes it when it expires. The actual endpoints are
grouped in `src/api/services.ts`:

- `authAPI` — OTP request/verify, register, login, logout, profile, addresses
- `productAPI` / `categoryAPI` / `heroAPI` — catalog data
- `orderAPI` — create and list orders
- `paymentAPI` — start a payment and verify the result

The admin panel uses its own set of calls and tokens in `src/api/admin.ts`.

## Deploying

`npm run build` produces a static bundle in `dist/` that you can host anywhere
that serves static files. Just make sure `VITE_API_URL` (and `VITE_WS_URL`, if
you use the live price feed) point at your real backend at build time.

---

CRAFTED IN TEHRAN · گالری طلا
