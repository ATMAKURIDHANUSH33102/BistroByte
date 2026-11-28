# BistroByte — Frontend

React frontend for **PS002 — Multi-Channel Restaurant Management & Kitchen Execution System**.
It talks only to the existing Spring Boot microservices through the **BistroByte API Gateway**
(`http://localhost:8080`). Every price, total, status and permission shown in the UI comes from
the backend; nothing is mocked.

- Customers browse the live menu, build a cart, check out (dine-in, takeaway or delivery), see
  their order history and track orders stage by stage.
- Kitchen staff work a dark kitchen-display board, move orders through the workflow, and mark
  dishes sold out.
- Administrators manage the menu (create, edit, price, availability, delete), see a live
  overview of orders, menu and users, and can use every kitchen screen.

Also in this folder: [`docs/API_INTEGRATION.md`](docs/API_INTEGRATION.md) (every endpoint, role,
request and response the UI uses) and [`docs/BACKEND_NOTES.md`](docs/BACKEND_NOTES.md) (backend
limitations and the smallest changes that would fix them — no backend file was modified).

## Tech stack

React 19 · TypeScript (strict) · Vite 8 · Tailwind CSS 4 · React Router 7 · Axios ·
React Hook Form + Zod · Lucide icons · Recharts · Vitest + Testing Library · Oxlint.

## Prerequisites

- Node.js 22.12 or newer (developed with Node 24) and npm. (The app itself runs on 20.19+, but the
  test runner needs 22.12+.)
- The five backend services running (see below).

## 1. Start the backend

Start the services from the repository root, in this order (STS, `start-all.ps1`, or
`mvn spring-boot:run` in each folder):

| Service | Folder | Port |
|---|---|---|
| Eureka Server | `BistroByte-eureka-server` | 9000 |
| User Service | `BistroByte-user-service` | 8081 |
| Menu Service | `BistroByte-menu-service` | 8082 |
| Order Service | `BistroByte-order-service` | 8083 |
| API Gateway | `BistroByte-api-gateway` | 8080 |

The User, Menu and Order services need the PostgreSQL database configured in their
`application.properties` (`jdbc:postgresql://localhost:5432/SoaProject`, user `postgres`). If your
local database differs, you can override it at launch **without editing the backend**, using
Spring's environment variables, for example:

```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/SoaProject SPRING_DATASOURCE_PASSWORD=your-password mvn spring-boot:run
```

After the gateway starts, give it ~30 seconds to fetch the Eureka registry. Until then it answers
`503`, which the UI shows as "Service temporarily unavailable — try again in a moment".

Demo accounts are seeded by the backend on first start (usernames `admin`, `staff1`,
`customer1`; the passwords are in
`BistroByte-user-service/src/main/java/soa/config/DataInitializer.java`). New sign-ups are always
customers.

## 2. Install and run the frontend

```bash
cd bistrobyte-frontend
npm install
npm run dev
```

Vite prints the URL — by default **http://localhost:5173/** (if that port is busy it picks the next
free one and prints it).

## Configuration

Copy `.env.example` to `.env` to change anything (all values are optional):

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8080` | The API Gateway. The only backend address the frontend knows. |
| `VITE_USE_API_PROXY` | `true` | `true`: the browser calls relative `/api/...` and the Vite dev/preview server forwards them to the gateway. Needed because the gateway has no CORS configuration. `false`: call the gateway directly (only after enabling CORS on the gateway — see `docs/BACKEND_NOTES.md`). |
| `VITE_API_TIMEOUT_MS` | `15000` | Request timeout. |
| `VITE_TRACKING_POLL_MS` | `15000` | Order-tracking auto-refresh interval; `0` disables it. |
| `VITE_KITCHEN_POLL_MS` | `20000` | Kitchen-board auto-refresh interval; `0` disables it. |
| `VITE_CURRENCY` / `VITE_LOCALE` | `INR` / `en-IN` | How backend decimal prices are displayed. |

Never put the database password or the JWT signing secret in these variables — anything prefixed
`VITE_` ends up in browser JavaScript. The frontend never signs or verifies tokens; it only reads
the token's `exp` claim to end an expired session promptly.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload and the `/api` proxy (port 5173). |
| `npm run build` | Type-checks (`tsc -b`) and builds to `dist/`. |
| `npm run preview` | Serves the production build on port 4173, with the same `/api` proxy. |
| `npm run typecheck` | TypeScript only. |
| `npm run lint` | Oxlint. |
| `npm test` | Vitest unit/component tests (no backend needed). |

## Screens

| Area | Route | Backend calls |
|---|---|---|
| Landing page | `/` | `GET /api/menu?available=true` (live menu preview) |
| Menu (guests and customers) | `/menu` | `GET /api/menu?category=&available=` |
| Cart | `/cart` | `GET /api/menu` (re-checks prices and availability) |
| Sign in / Create account | `/login`, `/register` | `POST /api/users/login`, `POST /api/users/register` |
| Customer home | `/home` | `GET /api/orders`, `GET /api/menu?available=true` |
| Checkout | `/checkout` | `GET /api/menu/{id}` per item, `POST /api/orders` |
| Order confirmation | `/orders/:id/confirmation` | Shows the `POST` response (or `GET /api/orders/{id}` after a reload) |
| My orders | `/orders` | `GET /api/orders?status=&channel=` |
| Order details | `/orders/:id` | `GET /api/orders/{id}`, `PATCH /api/orders/{id}/cancel` |
| Track an order | `/track`, `/track/:id` | `GET /api/orders/number/{n}`, `GET /api/orders/{id}/track`, `GET /api/orders/{id}` |
| Profile | `/profile` | `GET /api/users/username/{username}` |
| Kitchen board (staff, admin) | `/kitchen` | `GET /api/orders?status=&channel=`, `PATCH …/status`, `PATCH …/cancel` |
| Orders (staff, admin) | `/kitchen/orders` | Same, as a filterable table |
| Menu availability (staff, admin) | `/kitchen/availability` | `GET /api/menu`, `PATCH /api/menu/{id}/availability` |
| Admin dashboard | `/admin` | `GET /api/orders`, `GET /api/menu`, `GET /api/users` |
| Menu management | `/admin/menu` | `GET/POST/PUT/DELETE /api/menu`, `PATCH …/availability` |
| Users (read-only) | `/admin/users` | `GET /api/users` |

Role-based navigation: customers see Home, Menu, My orders, Track order and Profile; staff see the
kitchen board, orders and menu availability; admins see the dashboard, menu management, orders,
kitchen board and users. Route guards only decide which screens to offer — the backend authorises
every request, and its `403`s are shown as they are.

## How it handles the backend

- **Prices and totals:** the cart shows an *estimate* from current menu prices; the order total,
  order number and status displayed after checkout come from the `POST /api/orders` response.
- **Availability:** sold-out dishes can't be added; the cart and checkout re-check every item, and
  if a dish sells out between the check and the order, the backend's rejection is shown and the item
  is flagged with a Remove action.
- **Kitchen updates:** a status only changes on screen after the Order Service confirms it; the
  list is then re-fetched.
- **Tracking:** the page refreshes on request and, optionally, every 15 s while it's open and the
  order isn't finished. Polling pauses in background tabs and refreshes when you return. It is
  described as periodic refresh, not real-time — the backend has no push channel.
- **Sessions:** the token is kept in `sessionStorage` for this demo, so closing the tab signs you
  out and each tab has its own session (handy for showing the customer and kitchen side by side).
  Sessions end automatically at the token's expiry.
- **Errors:** network failures, timeouts, a stopped gateway, services still registering with
  Eureka, validation errors, sold-out items, missing orders, other customers' orders and permission
  errors each get a specific message and a recovery action. Java error text is never shown.

## Project structure

```
src/
  app/          App shell, routes, runtime config, role navigation
  api/          Axios client + interceptors, session store, error normalisation, auth/user/menu/order APIs
  components/   Domain components (menu card, order parts, tracking timeline, kitchen cards, charts, guards)
    ui/         Design system: buttons, badges, fields, modal & confirm dialog, feedback states, controls
  context/      Auth, cart (reducer) and toast providers
  hooks/        useApiQuery, usePolling, useOrderMutations, useDocumentTitle
  layouts/      Site (customer), Dashboard (staff/admin) and Auth layouts
  pages/        public/, auth/, customer/, staff/, admin/ + 403 and 404 pages
  styles/       Tailwind theme tokens and base styles
  test/         Vitest suites
  types/        TypeScript mirrors of the backend DTOs
  utils/        Formatting, order workflow, request builders, food photos, redirects
docs/           API integration reference and backend notes
```

## Verification

- `npm run build`, `npm run typecheck`, `npm run lint`: pass with no errors or warnings.
- `npm test`: 44 tests pass — request construction against the DTOs (URL, method, query, body,
  bearer header, no `role` on registration), error normalisation for every backend error shape,
  route guards per role, workflow rules, cart re-pricing, redirects and polling.
- End-to-end against the real services through the gateway (customer, staff and admin flows,
  sold-out rejection, ownership `403`s, token expiry and tampering, gateway down) and responsive
  layout at 375 px, 768 px and 1440 px.

## Known limitations

- Needs the Vite dev/preview proxy until the gateway gets a CORS configuration.
- The backend accepts any status change, so workflow order is enforced only in the UI.
- No backend endpoints exist for profile editing, password change, user management, menu images or
  analytics; those screens are read-only or omitted. Dish photos are illustrative Unsplash images
  matched by dish name or category (they need internet access; a branded placeholder is shown if
  one fails to load).
- See [`docs/BACKEND_NOTES.md`](docs/BACKEND_NOTES.md) for security and privacy notes about the
  backend.
