# DriveEase Fleet Operations — Faculty Demonstration Guide

This guide covers **Review 1 (Backend + Postman)**, **Review 2 (Full-Stack + MySQL)**, **Final Review (Deployment Plan)**, exact **MySQL verification queries**, and **Viva Q&A** for the existing DriveEase microservices workspace.

---

## 1. Architecture & Port Map

| Service / Component | Eureka Service ID | Port | Database |
|---|---|---|---|
| **Eureka Server** | — | `8761` | — |
| **API Gateway** | `API-GATEWAY` | `8080` | — |
| **Auth Service** | `AUTH-SERVICE` | `8081` | `driveease_db` (`users`) |
| **Vehicle Service** | `VEHICLE-SERVICE` | `8082` | `driveease_db` (`vehicles`, `maintenance_records`) |
| **Booking Service** | `BOOKING-SERVICE` | `8083` | `driveease_db` (`bookings`, `customers`) |
| **React Frontend (Vite)** | — | `5173` | Communicates via `http://localhost:8080` |

---

## 2. Exact Startup Order

Start services in separate terminals in this order (wait ~15s after Eureka starts):

```powershell
# 1. Eureka Server (8761)
cd "eureka-server"; .\mvnw.cmd spring-boot:run

# 2. Auth Service (8081)
cd "auth-service"; .\mvnw.cmd spring-boot:run

# 3. Vehicle Service (8082)
cd "vehicle-service"; .\mvnw.cmd spring-boot:run

# 4. Booking Service (8083)
cd "booking-service"; .\mvnw.cmd spring-boot:run

# 5. API Gateway (8080)
cd "api-gateway"; .\mvnw.cmd spring-boot:run

# 6. React Frontend (5173) — needed for Review 2
cd "frontend"; npm run dev
```

### Seed Demo Fleet Vehicles (Idempotent)
Run once after Vehicle Service and API Gateway are up:
```powershell
.\database\seed-demo-vehicles.ps1
```
This adds 9 Indian commercial fleet demo vehicles (`KA01AB2041`, `MH12DE3412`, `DL03CA7789`, `TN09BH5521`, `MH02EF8834`, `KA05MN4190`, `GJ01KL6623`, `UP16GH9012`, `HR55CV4410`) via `POST /vehicles` and skips any already present.

---

## 3. Review 1 — Backend & Postman Only

Import **`DriveEase_Postman_Collection.json`** into Postman. Open **http://localhost:8761** in a browser tab to show Eureka Service Discovery (`AUTH-SERVICE`, `VEHICLE-SERVICE`, `BOOKING-SERVICE`, `API-GATEWAY` all `UP`).

### Step-by-Step Postman Flow
1. **Negative Security Test:** Send `GET http://localhost:8080/vehicles` **without** an `Authorization` header.
   - **Expected:** `401 Unauthorized` (`{"status":401,"error":"Unauthorized","message":"Missing or invalid Authorization header"}`).
   - **Explain:** API Gateway's `JwtFilter` blocks unauthenticated requests before they reach downstream services.
2. **Login & Token Generation:** Send `POST http://localhost:8080/auth/login` with:
   ```json
   { "username": "admin", "password": "1234" }
   ```
   - **Expected:** `200 OK` with `token`, `username`, `role: "ADMIN"`. The collection script saves `{{jwt_token}}` automatically.
3. **List Vehicles via Gateway:** Send `GET http://localhost:8080/vehicles` (with `Bearer {{jwt_token}}`).
   - **Expected:** `200 OK` returning all vehicles from MySQL `driveease_db.vehicles`.
4. **Update Vehicle Status Directly:** Send `PUT http://localhost:8080/vehicles/KA01AB2041/status?status=BOOKED`, then revert with `?status=AVAILABLE`.
   - **Note:** Always use an actual `vehicleNumber` from MySQL (e.g. `KA01AB2041`), not a placeholder.
5. **Create Booking (Feign Inter-Service Call):** Send `POST http://localhost:8080/bookings` with:
   ```json
   {
     "customerName": "Rohan Sharma",
     "customerPhone": "9876543210",
     "customerEmail": "rohan.sharma@example.in",
     "pickupLocation": "Bengaluru",
     "vehicleNumber": "KA01AB2041",
     "startDate": "2026-12-01",
     "endDate": "2026-12-03"
   }
   ```
   - **Expected:** `201 Created` with `status: "CONFIRMED"` and calculated `totalAmount`. Booking Service calls Vehicle Service via OpenFeign (`PUT /vehicles/KA01AB2041/status?status=BOOKED`).
6. **Negative Test — Duplicate Booking:** Re-send the same `POST /bookings` for `KA01AB2041`.
   - **Expected:** `409 Conflict` (`"Vehicle is not available for booking: KA01AB2041"`).
7. **Negative Test — Missing Vehicle:** Send `GET http://localhost:8080/vehicles/number/INVALID999`.
   - **Expected:** `404 Not Found`.
8. **Cancel Booking (Soft-Cancel + Vehicle Release):** Send `DELETE http://localhost:8080/bookings/{{last_booking_id}}`.
   - **Expected:** `200 OK` (`{"message":"Booking cancelled successfully"}`). `GET /bookings/{{last_booking_id}}` shows `status: "CANCELLED"`, and `GET /vehicles/number/KA01AB2041` shows `status: "AVAILABLE"`.

---

## 4. Review 2 — Frontend + Backend + MySQL

Have **React (`http://localhost:5173`)** and **MySQL Workbench** (connected to `driveease_db`) open side by side.

1. **Open Frontend:** Go to `http://localhost:5173`.
2. **Register New Account:** Click **Register**, enter e.g. `faculty_demo` / `Demo@1234`, submit.
3. **Verify in MySQL:** Run Query A below to show `faculty_demo` saved with a `$2a$...` BCrypt hash.
4. **Log In:** Sign out from top-right menu, then sign in as `faculty_demo` / `Demo@1234`.
5. **Open Vehicle Directory:** Navigate to **Fleet Management** (`/vehicles`).
6. **Add Vehicle from Frontend:** Click **Add Vehicle**, enter `MH14XY2026`, `Sedan`, `Hyundai`, `Verna`, `Petrol`, `5`, `2500`, submit.
7. **Verify in MySQL:** Run Query B below to show `MH14XY2026` in `vehicles`.
8. **Create Booking from Frontend:** Go to **Bookings** (`/bookings`), click **New Booking**, select `MH14XY2026`, enter customer details, submit.
9. **Verify in MySQL:** Run Query C & D below to show the new row in `bookings` (`CONFIRMED`) and `MH14XY2026` updated to `BOOKED` in `vehicles`.
10. **Verify Unavailable in Frontend:** Go back to **Vehicle Availability** (`/availability`) and refresh (`F5`) — `MH14XY2026` no longer appears in available vehicles.
11. **Cancel Booking:** On **Bookings**, click Cancel on the booking and confirm.
12. **Verify in MySQL:** Run Query E below — booking row remains with `status = 'CANCELLED'`, and `MH14XY2026` returns to `AVAILABLE`.

---

## 5. Exact MySQL Verification Queries (`driveease_db`)

```sql
USE driveease_db;

-- A. Verify newly registered user exists (with BCrypt hash)
SELECT id, username, role, LEFT(password, 15) AS password_hash_prefix
FROM users
ORDER BY id DESC;

-- B. Verify newly added vehicle exists
SELECT id, vehicle_number, type, manufacturer, model, fuel_type, seating_capacity, daily_rate, status
FROM vehicles
ORDER BY id DESC;

-- C. Verify newly created booking exists
SELECT id, customer_name, customer_phone, pickup_location, vehicle_number, start_date, end_date, total_amount, status
FROM bookings
ORDER BY id DESC;

-- D. Verify vehicle status changed to BOOKED
SELECT id, vehicle_number, status, updated_at
FROM vehicles
WHERE vehicle_number = 'MH14XY2026';

-- E. Verify after cancellation: booking is CANCELLED and vehicle is AVAILABLE
SELECT id, vehicle_number, status FROM bookings ORDER BY id DESC LIMIT 3;
SELECT id, vehicle_number, status FROM vehicles WHERE vehicle_number = 'MH14XY2026';
```

---

## 6. Final Review — Cloud Deployment Plan

To deploy DriveEase to production:
1. **Containerization:** Create a multi-stage `Dockerfile` per Spring Boot service (`eclipse-temurin:17-jdk-alpine` build -> `17-jre-alpine` runtime) and a `Dockerfile` for `frontend/` (`node:20-alpine` `npm run build` -> `nginx:alpine` serving `dist/`).
2. **Orchestration (`docker-compose.yml`):** Define services `mysql` (8.0 with persistent volume), `eureka-server`, `auth-service`, `vehicle-service`, `booking-service`, `api-gateway`, and `frontend`.
3. **Environment Variables:** Externalize `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `EUREKA_CLIENT_SERVICEURL_DEFAULTZONE`, `JWT_SECRET` (minimum 256-bit random secret), and `VITE_API_BASE_URL` (public API Gateway URL).
4. **Managed Database & Cloud Hosting:** Provision MySQL 8 on Railway / Render / AWS RDS, deploy backend containers on Railway / Render / AWS ECS, and deploy `frontend/` on Vercel / Netlify with `VITE_API_BASE_URL` pointing to the live Gateway URL.
5. **Documentation & Final Check:** Push to GitHub with an updated `README.md`, then run the full registration -> vehicle -> booking -> cancellation flow against the public URL.

---

## 7. Common Errors & Quick Fixes

| Error | Cause | Fix |
|---|---|---|
| `503 Service Unavailable` right after startup | Services haven't finished registering with Eureka | Wait 20–30 seconds and retry; check `http://localhost:8761`. |
| `404` on `PUT /vehicles/{vehicleNumber}/status` | Placeholder plate used instead of real DB plate | Query `GET /vehicles` first and use an actual `vehicleNumber` (e.g. `KA01AB2041`). |
| `401 Unauthorized` | Missing or expired JWT token | Re-run `POST /auth/login` or sign in again on the frontend. |
| `Network Error` in browser | Gateway not running or stale browser cache | Ensure `api-gateway` is running on `8080`, then hard-refresh (`Ctrl+Shift+R`). |

---

## 8. Short Viva Answers

- **Microservices Architecture:** Splits the system into independent bounded services (`auth`, `vehicle`, `booking`) with separate ports and isolated responsibilities.
- **Eureka Service Discovery:** Central registry (`8761`) where each service registers itself so Gateway and Feign locate services by name (`VEHICLE-SERVICE`) instead of hardcoded IPs.
- **API Gateway:** Single entry point (`8080`) using Spring Cloud Gateway WebFlux for routing, centralized CORS, and JWT validation via `JwtFilter`.
- **JWT Security:** Stateless authentication where `auth-service` signs tokens with HS256 after BCrypt verification and `api-gateway` validates tokens on protected routes.
- **OpenFeign:** Declarative HTTP client in `booking-service` (`VehicleClient`) that communicates with `VEHICLE-SERVICE` via Eureka load balancing.
- **Spring Data JPA & MySQL:** Object-relational mapping (`@Entity`, `JpaRepository`) persisting `users`, `vehicles`, `bookings`, `customers`, and `maintenance_records` in `driveease_db`.
