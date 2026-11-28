# BistroByte — Frontend API Integration Reference

Source of truth: the Spring Boot code in this repository (controllers, DTOs, `SecurityConfig`
classes and `GlobalExceptionHandler`s). Every endpoint below was read from the code **and**
exercised against the running services through the API Gateway.

- **Single entry point:** API Gateway `http://localhost:8080` (Spring Cloud Gateway, `lb://` routes via Eureka on `:9000`).
- **Gateway routes** (`BistroByte-api-gateway/src/main/resources/application.properties`):
  `/api/users/**` → `BISTROBYTE-USER-SERVICE` (8081) · `/api/menu/**` → `BISTROBYTE-MENU-SERVICE` (8082) ·
  `/api/orders/**` → `BISTROBYTE-ORDER-SERVICE` (8083).
- **Auth:** stateless JWT (HS256). Header `Authorization: Bearer <token>`. Claims: `sub` = username,
  `username`, `role` (`CUSTOMER` | `STAFF` | `ADMIN`), `iat`, `exp` (24 h).
- **CORS:** the gateway has **no CORS configuration** (preflight `OPTIONS` → `403`, no
  `Access-Control-Allow-Origin` on responses). The frontend therefore calls relative `/api/...` URLs
  and the Vite dev/preview server proxies them to the gateway. See `BACKEND_NOTES.md`.

Frontend modules: `src/api/authApi.ts`, `userApi.ts`, `menuApi.ts`, `orderApi.ts` (one Axios
instance in `src/api/client.ts`). Types mirror the DTOs in `src/types/api.ts`.

---

## User Service — `/api/users`

| Method & path | Who (backend rule) | Request body | Success response | Used by |
|---|---|---|---|---|
| `POST /api/users/register` | Public | `RegisterRequest` `{ username (3–50), email (valid), password (≥ 6), role? }` | `201` `UserResponse` | Register page — **never sends `role`** |
| `POST /api/users/login` | Public | `LoginRequest` `{ username, password }` (both `@NotBlank`) | `200` `AuthResponse` `{ token, username, role }` | Sign-in page |
| `GET /api/users/username/{username}` | Any authenticated user | — | `200` `UserResponse` | Profile page |
| `GET /api/users` | `ADMIN` | — | `200` `UserResponse[]` | Admin › Users, Admin dashboard |
| `GET /api/users/{id}` | Any authenticated user | — | `200` `UserResponse` | *(not used)* |

`UserResponse` = `{ id, username, email, role, createdAt }`.
Registration returns **no token** — the UI sends the user to sign in.

Errors: `400` `{ error: "Validation Failed", details: { field: message } }` · `401`
`{ message: "Invalid username or password" }` · `409` `{ message: "Username '…' is already taken" }`
or `"Email '…' is already registered"`.

## Menu Service — `/api/menu`

| Method & path | Who (backend rule) | Request | Success response | Used by |
|---|---|---|---|---|
| `GET /api/menu?available=&category=` | Public | Query: `available` (`true`/`false`), `category` (`STARTER`, `MAIN_COURSE`, `BEVERAGE`, `DESSERT`, `SIDE`) — both optional, combinable | `200` `MenuItemResponse[]` | Landing, Menu, Cart re-check, Home, Admin, Availability |
| `GET /api/menu/{id}` | Public | — | `200` `MenuItemResponse` · `404` if unknown | Checkout availability re-check |
| `POST /api/menu` | `ADMIN` | `MenuItemRequest` | `201` `MenuItemResponse` | Admin › Menu (create) |
| `PUT /api/menu/{id}` | `ADMIN` | `MenuItemRequest` (replaces all fields) | `200` `MenuItemResponse` | Admin › Menu (edit, price change) |
| `PATCH /api/menu/{id}/availability` | `ADMIN`, `STAFF` | `{ available: boolean }` | `200` `MenuItemResponse` | Staff › Menu availability, Admin › Menu |
| `DELETE /api/menu/{id}` | `ADMIN` | — | `204` | Admin › Menu (delete, with confirmation) |

`MenuItemRequest` = `{ name (@NotBlank), description?, category (@NotNull), price (≥ 0.01), available? (default true), preparationTime (≥ 1) }`.
`MenuItemResponse` = `{ id, name, description, category, price, available, preparationTime, createdAt, updatedAt }`.

Name/description search and sorting are done in the browser — there is no search endpoint.

## Order Service — `/api/orders`

| Method & path | Who (backend rule) | Request | Success response | Used by |
|---|---|---|---|---|
| `POST /api/orders` | `CUSTOMER`, `ADMIN` | `CreateOrderRequest` | `201` `OrderResponse` | Checkout |
| `GET /api/orders?status=&channel=` | Authenticated. `CUSTOMER` → **own orders only** (server-side); `STAFF`/`ADMIN` → all | Query: `status`, `channel` (optional, combinable) | `200` `OrderResponse[]` | My orders, Home, Track lookup, Kitchen board, Staff/Admin orders, Admin dashboard |
| `GET /api/orders/{id}` | Authenticated; customers only their own (`403` otherwise) | — | `200` `OrderResponse` | Order details, Confirmation (after reload), Tracking |
| `GET /api/orders/number/{orderNumber}` | Same ownership rule | — | `200` `OrderResponse` | Track lookup by order number |
| `GET /api/orders/{id}/track` | Same ownership rule | — | `200` `OrderTrackingResponse` | Tracking page |
| `PATCH /api/orders/{id}/status` | `STAFF`, `ADMIN` | `{ status: OrderStatus }` | `200` `OrderResponse` | Kitchen board, Staff/Admin orders |
| `PATCH /api/orders/{id}/cancel` | Authenticated. Customers: own order **and** status `PLACED`; staff/admin: any order | — | `200` `OrderResponse` | Order details / tracking (customer), Kitchen board & Orders (staff/admin) |
| `GET /api/orders/track/{orderNumber}` | Any authenticated user — **no ownership check** | — | `200` `OrderTrackingResponse` | *(deliberately not used — see BACKEND_NOTES.md)* |

`CreateOrderRequest` = `{ channel (@NotNull: DINE_IN | TAKEAWAY | DELIVERY), items (@NotEmpty: [{ menuItemId, quantity ≥ 1 }]), tableNumber?, deliveryAddress?, specialInstructions? }`.
Service rules: `tableNumber` required for `DINE_IN`; non-blank `deliveryAddress` required for
`DELIVERY`; every item is fetched from the Menu Service, unavailable items are rejected, and the
**unit price and total are computed by the backend**.

Example body the UI sends (`src/utils/orderRequest.ts` only includes the channel-relevant field):

```json
{ "channel": "DINE_IN", "tableNumber": 7, "items": [{ "menuItemId": 1, "quantity": 2 }], "specialInstructions": "Less spicy please" }
```

`OrderResponse` = `{ id, orderNumber, customerUsername, channel, status, totalAmount, tableNumber, deliveryAddress, specialInstructions, items: [{ id, menuItemId, menuItemName, unitPrice, quantity, subtotal }], createdAt, updatedAt }`.

`OrderTrackingResponse` = `{ orderNumber, currentStatus, channel, estimatedMinutesRemaining, progressTimeline: string[], lastUpdated }`
— `progressTimeline` entries look like `"[PLACED at 23:44:26] Order successfully received by BistroByte"`;
the estimate is a fixed value per status chosen by the backend.

Statuses: `PLACED`, `CONFIRMED`, `PREPARING`, `READY_FOR_PICKUP`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED`.

## Error responses and how the UI treats them

| Situation (verified live) | Backend response | UI behaviour (`src/api/errors.ts`) |
|---|---|---|
| Bean validation failure | `400 { error: "Validation Failed", details: {…} }` | Field-level errors on the form |
| Missing table number / delivery address | `400 { message: "Table number is required for Dine-in orders" }` | Error on the matching checkout field |
| Sold-out item at order time | `400 { error: "Order Processing Error", message: "Menu item '…' (ID: n) is currently sold out…" }` | Message shown; cart re-checked; item flagged with a Remove action |
| Unknown menu item id in an order | `400` with the Menu Service's raw error embedded in `message` | Rewritten to "Menu item #n is no longer on the menu…" |
| Order not found | `400 { message: "Order not found with id: n" }` (the Order Service uses 400, not 404) | "Order not found" state |
| Customer opens another customer's order | `403 { message: "You do not have permission to access or modify this order" }` | "This order isn't on your account" |
| Missing / invalid / expired token, or wrong role | `403` **with an empty body** (Spring Security default; no 401 is ever produced for tokens) | Honest message covering both causes + "Sign in again". Expiry is also detected client-side from the `exp` claim |
| Customer cancels after the kitchen confirmed | `400 { message: "Order cannot be cancelled because it is already CONFIRMED" }` | Error toast; order reloaded |
| Wrong password | `401 { message: "Invalid username or password" }` | Form error, username kept |
| Duplicate username/email | `409` | Error on the matching field |
| Unknown enum in a query/body (e.g. `?category=FOO`) | `500` with a Java conversion message | Generic message; technical text never shown |
| Service not registered with Eureka yet | Gateway `503` JSON | "Service temporarily unavailable…" with retry |
| Gateway not running (through the dev proxy) | `502` empty body | "Can't reach the BistroByte API Gateway…" with retry |
| Network down / timeout | No response / `ECONNABORTED` | Network / timeout message with retry |
