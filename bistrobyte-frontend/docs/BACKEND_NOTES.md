# Backend limitations found while integrating the frontend

**No backend file was changed for this frontend.** Each item below states what the backend does
today (read from the code, and — unless noted — confirmed against the running services), how the frontend copes, and the smallest
backend change that would remove the limitation, should you choose to make it.

## 1. The API Gateway has no CORS configuration *(affects deployment)*

- **Today:** a browser on another origin (e.g. `http://localhost:5173`) gets `403` on every CORS
  preflight and no `Access-Control-Allow-Origin` header on responses, so direct browser calls to
  `http://localhost:8080` fail. The root `README.md` mentions "global CORS", but the gateway's
  `application.properties` contains none.
- **Frontend workaround:** the Vite dev server and `vite preview` proxy `/api/**` to the gateway
  (`vite.config.ts`). The browser stays same-origin; requests still go through the gateway.
- **Smallest backend change** (gateway `application.properties`, explicit origin, no wildcard):

  ```properties
  spring.cloud.gateway.globalcors.cors-configurations.[/**].allowed-origins=http://localhost:5173
  spring.cloud.gateway.globalcors.cors-configurations.[/**].allowed-methods=GET,POST,PUT,PATCH,DELETE,OPTIONS
  spring.cloud.gateway.globalcors.cors-configurations.[/**].allowed-headers=Authorization,Content-Type
  ```

  Then set `VITE_USE_API_PROXY=false` to call the gateway directly.

## 2. Public registration accepts a `role` field *(security)*

- **Today:** `RegisterRequest.role` is honoured by `UserService.register`, so anyone can
  `POST /api/users/register` with `"role": "ADMIN"` and create an administrator (confirmed by
  reading the code; deliberately not exercised).
- **Frontend:** never sends `role` (asserted by a unit test). This does not stop a direct API call.
- **Smallest backend change:** in `UserService.register`, always use `Role.CUSTOMER` for public
  registration (create staff/admin accounts through a separate admin-only path).

## 3. `GET /api/orders/track/{orderNumber}` has no ownership check *(privacy)*

- **Today:** any signed-in user can track any order if they know its number.
- **Frontend:** does not use this endpoint. Customers look orders up with
  `GET /api/orders/number/{orderNumber}` (ownership enforced) and then track by id.
- **Smallest backend change:** apply the same `CUSTOMER` ownership check as `trackOrder(id, …)`.

## 4. Any signed-in user can read any profile *(privacy)*

- **Today:** `GET /api/users/username/{username}` and `GET /api/users/{id}` only require
  authentication, so a customer can read another user's email address.
- **Frontend:** only ever requests the signed-in user's own username.
- **Smallest backend change:** allow the lookup when the path username equals the token subject or
  the caller is `ADMIN`.

## 5. Order status transitions are not validated

- **Today:** `PATCH /api/orders/{id}/status` accepts any status from any status (e.g. `DELIVERED` →
  `PLACED`, or reviving a `CANCELLED` order).
- **Frontend:** offers only the next step of each channel's workflow
  (`src/utils/orderWorkflow.ts`) plus cancel, but cannot prevent direct API calls.
- **Smallest backend change:** a transition table in `OrderService.updateOrderStatus` that rejects
  invalid moves with `IllegalStateException` (already mapped to `400`).

## 6. Authentication failures return `403`, never `401`

- **Today:** none of the services configure an authentication entry point, so a missing, malformed,
  tampered or expired token yields `403` with an empty body — the same as a valid token with the
  wrong role.
- **Frontend:** checks the token's `exp` claim locally (ends the session on time), and explains an
  empty `403` honestly with a "Sign in again" action.
- **Smallest backend change:** `http.exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))`
  in each service's `SecurityConfig`.

## 7. Other behaviour worth knowing

- "Order not found" is returned as `400`, not `404` (the Order Service maps `NoSuchElementException`
  to `BAD_REQUEST`). The frontend detects the message and shows a not-found state.
- An unknown enum in a query or body (e.g. `?category=FOO`, `{"status":"FOO"}`) returns `500` with a
  Java conversion message. The frontend only sends valid enum values and never displays that text.
- The JWT secret is hard-coded in each `JwtService` with `@Value("<literal>")`, so the
  `jwt.secret` property in `application.properties` is not actually used. The database password is
  also committed in `application.properties`. Neither is ever exposed to the frontend.
- The root `README.md` describes ports `8000`/`8761` and a `dinesync` database; the code actually
  uses gateway `8080`, Eureka `9000` and database `SoaProject`.
- `spring.cloud.gateway.discovery.locator.enabled=true` also exposes services under
  `/bistrobyte-user-service/**` etc. The frontend uses only the explicit `/api/**` routes.
- There are no endpoints for user management (role changes, deactivation), profile editing,
  password change, categories (fixed enum), or analytics. The UI either omits these or labels them
  read-only; the admin dashboard computes its figures from `GET /api/orders`, `GET /api/menu` and
  `GET /api/users`.
