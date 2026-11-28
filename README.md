# BistroByte Hospitality — Multi-Channel Restaurant Management & Kitchen Execution System
**Project Code:** PS002  
**Architecture:** Microservices Architecture (Spring Boot 3.3.4, Java 17, Spring Cloud 2023.0.3, PostgreSQL)  
# BistroByte — Multi-Channel Restaurant Operations & Kitchen Management System
**Project Code:** PS002 — Multi-Channel Restaurant Management & Kitchen Execution System  
**Product Name:** BistroByte  
**Architecture:** 5 Independent Spring Boot Microservices (Spring Boot 3.3.4, Java 17, Spring Cloud 2023.0.3, PostgreSQL)  
**Package Convention:** Skill-Style Base Package `soa.*` (`soa.controller`, `soa.service`, `soa.repository`, `soa.entity`, `soa.dto`, `soa.config`, `soa.security`, `soa.exception`)  
**Target Review:** University SOA Programming & Microservices Review-1  

---

## 1. Project Overview

BistroByte Hospitality is a real-time, multi-channel restaurant management and kitchen execution backend system. It automates operations across **Dine-in**, **Takeaway**, and **Delivery** ordering channels with:
- **Centralized Service Discovery** (Netflix Eureka Server on Port `8761`)
**BistroByte** is a real-time, multi-channel restaurant management and kitchen execution backend system. It automates operations across **Dine-in**, **Takeaway**, and **Delivery** ordering channels with:
- **Centralized Service Discovery** (Netflix Eureka Server on Port `8761`, application name `eurekaserver`)
- **Unified Entry Point & Routing** (Spring Cloud Gateway on Port `8000`)
- **Role-Based JWT Security** (`CUSTOMER`, `STAFF`, `ADMIN`) with BCrypt password hashing
- **Dynamic Menu Availability** with real-time sold-out toggling
- **Resilient Inter-Service Communication** (`@LoadBalanced RestClient` via Eureka)
- **Resilient Inter-Service Communication** (`@LoadBalanced RestClient` via Eureka service discovery)
- **Authoritative Price Validation & Sold-Out Rejection** (Order Service queries Menu Service)
- **Kitchen Execution Tracking** with end-to-end milestone lifecycle
- **Kitchen Execution Tracking** with end-to-end milestone lifecycle (`PLACED` &rarr; `CONFIRMED` &rarr; `PREPARING` &rarr; `READY_FOR_PICKUP` &rarr; `DELIVERED`)

---

## 2. Microservices Architecture

```
                          ┌─────────────────────────────────────┐
                          │         Postman / Client            │
                          └──────────────────┬──────────────────┘
                                             │ (Port 8000)
                                             ▼
                          ┌─────────────────────────────────────┐
                          │        BistroByte-api-gateway       │
                          │        BistroByte-api-gateway       │
                          └──────┬───────────┬───────────┬──────┘
                                 │           │           │
     ┌───────────────────────────┘           │           └───────────────────────────┐
     │ /api/users/**                         │ /api/menu/**                          │ /api/orders/**
     ▼                                       ▼                                       ▼
┌─────────────────────────┐     ┌─────────────────────────┐     ┌─────────────────────────┐
│  BistroByte-user-service│     │ BistroByte-menu-service │     │ BistroByte-order-service│
│  BistroByte-user-service│     │ BistroByte-menu-service │     │ BistroByte-order-service│
│       (Port 8081)       │     │       (Port 8082)       │     │       (Port 8083)       │
└────────────┬────────────┘     └────────────┬────────────┘     └────────────┬────────────┘
             │                               │ ◄─────────────────────────────┤ (RestClient via Eureka)
             ▼                               ▼                               ▼
    ┌───────────────────────────────────────────────────────────────────────────┐
    │                PostgreSQL Database: dinesync (Port 5432)                │
    │                    Tables: users, menu_items, orders, order_items         │
    └───────────────────────────────────────────────────────────────────────────┘
                                             ▲
                                             │ Service Discovery (Port 8761)
                                ┌────────────┴────────────┐
                                │ BistroByte-eureka-server│
                                │ BistroByte-eureka-server│
                                └─────────────────────────┘
```

### Microservice Summary

| Service | Port | Database | Responsibilities |
|---|---|---|---|
| **BistroByte-eureka-server** | `8761` | None | Service Registry & Discovery Dashboard (`http://localhost:8761`) |
| **BistroByte-api-gateway** | `8000` | None | Single entry point, routing (`lb://`), global CORS, Header propagation |
| **BistroByte-user-service** | `8081` | `dinesync` | User Registration, BCrypt password hashing, JWT issuance, User lookup |
| **BistroByte-menu-service** | `8082` | `dinesync` | Menu CRUD, Dynamic item availability toggle (`/availability`), category filtering |
| **BistroByte-order-service** | `8083` | `dinesync` | Multi-channel orders (`DINE_IN`, `TAKEAWAY`, `DELIVERY`), sold-out check, tracking |
| Service | Port | Database | Responsibilities | Package Structure |
|---|---|---|---|---|
| **BistroByte-eureka-server** | `8761` | None | Service Registry & Discovery Dashboard (`http://localhost:8761`) | `soa.Application` |
| **BistroByte-api-gateway** | `8000` | None | Single entry point, routing (`lb://`), global CORS, Header propagation | `soa.Application`, `soa.controller`, `soa.service` |
| **BistroByte-user-service** | `8081` | `dinesync` | User Registration, BCrypt password hashing, JWT issuance, User lookup | `soa.*` (controller, service, repository, entity, dto, security, config, exception) |
| **BistroByte-menu-service** | `8082` | `dinesync` | Menu CRUD, Dynamic item availability toggle (`/availability`), category filtering | `soa.*` (controller, service, repository, entity, dto, config, security, exception) |
| **BistroByte-order-service** | `8083` | `dinesync` | Multi-channel orders (`DINE_IN`, `TAKEAWAY`, `DELIVERY`), sold-out check, tracking | `soa.*` (controller, service, repository, entity, dto, config, security, exception) |

---

## 3. Technology Stack
## 3. Package Organization (SOA Skill Convention)

- **Language**: Java 17 (OpenJDK / Eclipse Temurin 17)
- **Framework**: Spring Boot 3.3.4
- **Cloud Components**: Spring Cloud 2023.0.3 (Eureka Server, Eureka Discovery Client, Spring Cloud Gateway, Spring Cloud LoadBalancer)
- **Database & ORM**: PostgreSQL, Spring Data JPA, Hibernate 6
- **Security & Tokens**: Spring Security 6, JJWT 0.12.6, BCrypt Password Encoder
- **Inter-Service Communication**: `@LoadBalanced RestClient` (matching university skills)
- **Validation**: Jakarta Bean Validation (`spring-boot-starter-validation`)
- **Testing**: JUnit 5, Spring Boot Test, H2 (test-scope isolated in-memory testing)
Every service strictly follows the standard university Skill package structure under base package `soa`:

```
src/main/java/
└── soa/
    ├── Application.java
    ├── controller/
    ├── service/
    ├── repository/
    ├── entity/
    ├── dto/
    ├── config/
    ├── security/
    └── exception/
```

- **Eureka Server**: `soa.Application`
- **API Gateway**: `soa.Application`, `soa.controller.*`, `soa.service.*`
- **User Service**: `soa.Application`, `soa.controller.*`, `soa.service.*`, `soa.repository.*`, `soa.entity.*`, `soa.dto.*`, `soa.security.*`, `soa.config.*`, `soa.exception.*`
- **Menu Service**: `soa.Application`, `soa.controller.*`, `soa.service.*`, `soa.repository.*`, `soa.entity.*`, `soa.dto.*`, `soa.security.*`, `soa.config.*`, `soa.exception.*`
- **Order Service**: `soa.Application`, `soa.controller.*`, `soa.service.*`, `soa.repository.*`, `soa.entity.*`, `soa.dto.*`, `soa.security.*`, `soa.config.*`, `soa.exception.*`

---

## 4. How to Import and Run

### Option A: Running from Spring Tool Suite (STS)
Each microservice is a **standard independent Maven project** that can be imported cleanly:
Each microservice is a **standard independent Maven project** that can be imported cleanly into STS:
1. Open **Spring Tool Suite (STS)**.
2. Go to **File -> Import... -> Maven -> Existing Maven Projects**.
3. Set **Root Directory** to `D:\Soa_Project`.
4. Select all 5 projects (and root POM if desired):
   - `BistroByte-eureka-server`
   - `BistroByte-api-gateway`
   - `BistroByte-user-service`
   - `BistroByte-menu-service`
   - `BistroByte-order-service`
4. Select all 5 projects (and root POM):
   - `BistroByte-eureka-server`
   - `BistroByte-api-gateway`
   - `BistroByte-user-service`
   - `BistroByte-menu-service`
   - `BistroByte-order-service`
5. Click **Finish**.
6. Set the `DB_PASSWORD` environment variable in STS Run Configurations or use default `root`:
   - *Right click project -> Run As -> Run Configurations... -> Environment tab -> Add `DB_PASSWORD`*.
7. Start projects in this order:
   1. `EurekaServerApplication` (Port 8761)
   2. `UserServiceApplication` (Port 8081)
   3. `MenuServiceApplication` (Port 8082)
   4. `OrderServiceApplication` (Port 8083)
   5. `ApiGatewayApplication` (Port 8000)
   1. `BistroByte-eureka-server` (`soa.Application` on Port 8761)
   2. `BistroByte-user-service` (`soa.Application` on Port 8081)
   3. `BistroByte-menu-service` (`soa.Application` on Port 8082)
   4. `BistroByte-order-service` (`soa.Application` on Port 8083)
   5. `BistroByte-api-gateway` (`soa.Application` on Port 8000)

### Option B: Quick Start via Command Line
Run the included launcher scripts from the project root:
- **Windows Batch**: Double-click `start-all.bat` (defaults to password `root`).
- **PowerShell**: Run `.\start-all.ps1`.

### Option C: Manual Maven Command Line
```powershell
# In PowerShell:
$env:DB_PASSWORD = "root"

# 1. Start Eureka Server
cd BistroByte-eureka-server
cd BistroByte-eureka-server
..\mvnw.cmd spring-boot:run

# 2. In a new terminal, start User Service
cd BistroByte-user-service
cd BistroByte-user-service
..\mvnw.cmd spring-boot:run

# 3. In a new terminal, start Menu Service
cd BistroByte-menu-service
cd BistroByte-menu-service
..\mvnw.cmd spring-boot:run

# 4. In a new terminal, start Order Service
cd BistroByte-order-service
cd BistroByte-order-service
..\mvnw.cmd spring-boot:run

# 5. In a new terminal, start API Gateway
cd BistroByte-api-gateway
cd BistroByte-api-gateway
..\mvnw.cmd spring-boot:run
```

---

## 5. Security & Environment Configuration

Matching previous university SOA Skill values:
Matching university SOA Skill values:
- `spring.datasource.url=${DB_URL:jdbc:postgresql://localhost:5432/dinesync}`
- `spring.datasource.username=${DB_USERNAME:postgres}`
- `spring.datasource.password=${DB_PASSWORD:root}`
- `eureka.client.service-url.defaultZone=${EUREKA_SERVER_URL:http://localhost:8761/eureka/}`
- `jwt.secret=${JWT_SECRET:BistroByteHospitalitySuperSecretKeyForJwtAuthenticationReview12026!}`
- `jwt.secret=${JWT_SECRET:DineSyncHospitalitySuperSecretKeyForJwtAuthenticationReview12026!}`
- `jwt.expiration=${JWT_EXPIRATION:86400000}` (24 hours)

---

## 6. Pre-Seeded Demonstration Data

On the very first application startup, the services automatically seed demo records:
On the first application startup, the services automatically seed demo records:

### Users (`dinesync.users`)
| Username | Password | Role | Description |
|---|---|---|---|
| `admin` | `admin123` | `ADMIN` | Restaurant General Manager |
| `staff1` | `staff123` | `STAFF` | Kitchen Head & Floor Staff |
| `customer1` | `customer123` | `CUSTOMER` | Registered Dining Customer |

### Starter Menu (`dinesync.menu_items`)
| ID | Dish Name | Category | Price (₹) | Available | Prep Time |
|---|---|---|---|---|---|
| 1 | Chicken Biryani | `MAIN_COURSE` | ₹280.00 | `true` | 25 mins |
| 2 | Paneer Butter Masala | `MAIN_COURSE` | ₹220.00 | `true` | 20 mins |
| 3 | Crispy Corn Chilli Pepper | `STARTER` | ₹160.00 | `true` | 15 mins |
| 4 | Mango Lassi | `BEVERAGE` | ₹90.00 | `true` | 5 mins |
| 5 | Gulab Jamun | `DESSERT` | ₹80.00 | `true` | 5 mins |
| 6 | Garlic Butter Naan | `SIDE` | ₹50.00 | `true` | 10 mins |

---

## 7. Review-1 Postman Demonstration Guide

Import the ready-to-use Postman collection: `BistroByte_Postman_Collection.json`.
Import the ready-to-use Postman collection: `BistroByte_Postman_Collection.json`.

### Scenario 1: Authentication & Role-Based Access
1. **Login as Customer**:
   - `POST http://localhost:8000/api/users/login` with `{"username": "customer1", "password": "customer123"}`.
   - Saves token as `{{customerToken}}`.
2. **Login as Admin**:
   - `POST http://localhost:8000/api/users/login` with `{"username": "admin", "password": "admin123"}`.
   - Saves token as `{{adminToken}}`.
3. **Role-Based 403 Forbidden Demonstration**:
   - Call `GET http://localhost:8000/api/users` with `{{customerToken}}` -> **HTTP 403 Forbidden**.
   - Call `POST http://localhost:8000/api/menu` with `{{customerToken}}` -> **HTTP 403 Forbidden**.
   - Call `GET http://localhost:8000/api/users` with `{{adminToken}}` -> **HTTP 200 OK** (Returns user list).

### Scenario 2: Dynamic Menu Availability & Sold-Out Enforcement
1. **Toggle Sold-Out**:
   - Staff/Admin calls `PATCH http://localhost:8000/api/menu/1/availability` with `{"available": false}`.
   - Item 1 (Chicken Biryani) is now marked sold out.
2. **Prevent Sold-Out Order (Review-1 Critical Requirement)**:
   - Customer calls `POST http://localhost:8000/api/orders` ordering item 1.
   - **Response**: **HTTP 400 Bad Request** with message:  
     `"Menu item 'Chicken Biryani' (ID: 1) is currently sold out and unavailable for ordering"`.
3. **Restore Availability**:
   - Staff/Admin calls `PATCH http://localhost:8000/api/menu/1/availability` with `{"available": true}`.

### Scenario 3: Multi-Channel Ordering & Authoritative Pricing
1. **Place Dine-In Order**:
   - Customer calls `POST http://localhost:8000/api/orders` with:
     ```json
     {
       "channel": "DINE_IN",
       "tableNumber": 5,
       "items": [
         {"menuItemId": 1, "quantity": 2},
         {"menuItemId": 4, "quantity": 1}
       ]
     }
     ```
   - **Authoritative Pricing**: Order Service queries Menu Service via `@LoadBalanced RestClient`.
   - Total amount is computed automatically: `(280.00 * 2) + (90.00 * 1) = ₹650.00`.
   - **Response**: **HTTP 201 Created** with unique `orderNumber` (e.g. `ORD-1790155123161-3107`).
2. **Place Delivery Order**:
   - Customer calls `POST http://localhost:8000/api/orders` with `channel: "DELIVERY"`, `deliveryAddress: "Flat 402, Royal Palms, Outer Ring Road"`.

### Scenario 4: Kitchen Execution & Order Tracking
1. **Customer Tracks Order**:
   - `GET http://localhost:8000/api/orders/{id}/track` -> Shows status `PLACED`, estimated 30 mins remaining, and timeline milestone: `"[PLACED] Order successfully received by BistroByte"`.
   - `GET http://localhost:8000/api/orders/{id}/track` -> Shows status `PLACED`, estimated 30 mins remaining, and timeline milestone: `"[PLACED] Order successfully received by BistroByte"`.
2. **Kitchen Staff Updates Status**:
   - Staff calls `PATCH http://localhost:8000/api/orders/{id}/status` with `{"status": "PREPARING"}`.
   - Then `{"status": "READY_FOR_PICKUP"}`.
   - Then `{"status": "DELIVERED"}`.
3. **Customer Attempting Status Update**:
   - Customer calls `PATCH http://localhost:8000/api/orders/{id}/status` -> **HTTP 403 Forbidden**.
4. **Final Tracking Verification**:
   - Customer calls `GET http://localhost:8000/api/orders/{id}/track` -> Shows all 4 completed milestones!

---

## 8. REST API Reference

### User Service (`/api/users`)
- `POST /api/users/register` — Register a customer or staff
- `POST /api/users/login` — Login and receive JWT token
- `GET /api/users/{id}` — Get user profile by ID
- `GET /api/users/username/{username}` — Lookup user by username
- `GET /api/users` — List all registered users (*ADMIN only*)

### Menu Service (`/api/menu`)
- `GET /api/menu` — List menu items (supports `?available=true` and `?category=MAIN_COURSE`)
- `GET /api/menu/{id}` — Get single item details
- `POST /api/menu` — Add new menu item (*ADMIN only*)
- `PUT /api/menu/{id}` — Update menu item (*ADMIN only*)
- `PATCH /api/menu/{id}/availability` — Toggle item availability (*STAFF / ADMIN*)
- `DELETE /api/menu/{id}` — Delete menu item (*ADMIN only*)

### Order Service (`/api/orders`)
- `POST /api/orders` — Place order across channels (*CUSTOMER / ADMIN*)
- `GET /api/orders` — View orders (*CUSTOMER sees own; STAFF/ADMIN see all*)
- `GET /api/orders/{id}` — Get order details
- `GET /api/orders/number/{orderNumber}` — Get order by order number
- `GET /api/orders/{id}/track` — Get order status and tracking timeline
- `GET /api/orders/track/{orderNumber}` — Public / Kitchen tracking endpoint
- `PATCH /api/orders/{id}/status` — Advance order status (*STAFF / ADMIN*)
- `PATCH /api/orders/{id}/cancel` — Cancel order (*CUSTOMER if PLACED; ADMIN anytime*)

---

## 9. Verification Commands
To re-run the automated test suite across all 5 modules:
```powershell
.\mvnw.cmd clean test
```
All 5 modules build in approximately 1 minute with **BUILD SUCCESS** and 0 errors.
