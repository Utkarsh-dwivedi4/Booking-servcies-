# DriveEase — Frontend to MySQL Database Connection Guide

This guide explains **exactly** what each page in your React frontend displays, where every piece of data comes from, how it traces through the API Gateway and Spring Boot microservices to MySQL, and why you should query **`driveease_db`** (not `driveease_vehicle_db`).

---

## 1. Important: Which MySQL Database Does the Backend Use?

In your MySQL Workbench, you may see older schemas such as `driveease_vehicle_db`, `driveease_auth_db`, and `driveease_booking_db`.

However, all three running Spring Boot microservices (`auth-service`, `vehicle-service`, `booking-service`) are configured in their `application.properties` to connect to **one unified database**:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/driveease_db
```

- **If you add a row to `driveease_vehicle_db.vehicles` in MySQL Workbench**, it will **NOT** appear on the website because `vehicle-service` reads from **`driveease_db.vehicles`**.
- **If you add a row to `driveease_db.vehicles` in MySQL Workbench**, it **WILL** appear on the website as soon as you refresh the page (`F5`).
- **If you add a vehicle through the website**, it is saved directly into **`driveease_db.vehicles`** via `POST http://localhost:8080/vehicles` and remains after refreshing.

### Live Verification Result (`GET http://localhost:8080/vehicles`)
When queried through the API Gateway (`http://localhost:8080/vehicles`), the backend currently returns **12 real vehicles** from `driveease_db.vehicles`:
- `AP39AB1234` (Sedan — AVAILABLE)
- `TS09AB5678` (SUV — AVAILABLE)
- `KA01AB2041` (Hatchback — AVAILABLE)
- `MH12DE3412` (Hatchback — AVAILABLE)
- `DL03CA7789` (Sedan — AVAILABLE)
- `TN09BH5521` (Sedan — AVAILABLE)
- `MH02EF8834` (SUV — AVAILABLE)
- `KA05MN4190` (SUV — AVAILABLE)
- `GJ01KL6623` (MPV — AVAILABLE)
- `UP16GH9012` (MPV — AVAILABLE)
- `HR55CV4410` (Commercial Van — AVAILABLE)
- `UP32DE1234` (SUV — AVAILABLE)

---

## 2. Is Any Fake or Hardcoded Data Used?

**No.** Every page in `frontend/src/pages/` fetches live data from `http://localhost:8080` (`VITE_API_BASE_URL` in `frontend/.env`) via `frontend/src/api/axiosInstance.js`:
- **No** hardcoded vehicle arrays, dummy dashboard counts, random chart numbers, or fake booking records exist in `frontend/src/`.
- `localStorage` is used **only** for:
  - `driveease_token` — JWT session token (`axiosInstance.js`, `AuthContext.jsx`)
  - `driveease_user` — logged-in username & role (`AuthContext.jsx`)
  - `driveease_theme` — selected UI theme preference (`ThemeContext.jsx`)
- If an API call fails, pages show a real `ErrorState` component with the actual error message and a **Retry** button (never fake fallback records).
- If a MySQL table has 0 rows, pages show a real `EmptyState` message.

---

## 3. Complete Data Flow: Frontend → Gateway → Microservice → MySQL

### A. Login & Registration (`LoginPage.jsx`)
- **Displays:** Sign In and Create Account forms.
- **Flow:**
  1. `frontend/src/pages/auth/LoginPage.jsx` → `AuthContext.jsx` → `frontend/src/api/authApi.js` (`login` / `register`)
  2. `POST http://localhost:8080/auth/login` or `POST http://localhost:8080/auth/register`
  3. **API Gateway** (`api-gateway`) routes `/auth/**` → `lb://AUTH-SERVICE` (`8081`)
  4. `AuthController.java` (`login` / `register`) → `AuthService.java` (hashes password with `BCryptPasswordEncoder`)
  5. `UserRepository.java` (`findByUsername`, `existsByUsername`, `save`)
  6. **MySQL Table:** `driveease_db.users` (`id`, `username`, `password`, `role`)

### B. Executive Overview Dashboard (`OverviewPage.jsx`)
- **Displays:** 5 KPI cards (Total Fleet, Available, Active Bookings, Maintenance, Utilization %), Fleet Status Pie Chart, Booking Activity Bar Chart, and Recent Bookings table.
- **Flow:**
  1. `frontend/src/pages/dashboard/OverviewPage.jsx` → `analyticsApi.fetchOperationalSnapshot()` (`frontend/src/api/analyticsApi.js`)
  2. Calls `vehicleApi.getAll()`, `bookingApi.getAll()`, and `maintenanceApi.getAll()` in parallel through `http://localhost:8080`
  3. **API Gateway** validates JWT in `JwtFilter.java` and routes `/vehicles/**` & `/maintenance/**` → `VEHICLE-SERVICE` (`8082`), `/bookings/**` → `BOOKING-SERVICE` (`8083`)
  4. Counts, percentages, and chart series are computed directly from the returned database rows.

### C. Fleet Management & Vehicle Availability (`VehiclesPage.jsx`)
- **Displays:** Vehicle directory table/cards (`vehicleNumber`, `type`, `manufacturer`, `model`, `fuelType`, `seatingCapacity`, `dailyRate`, `status`), Add/Edit Vehicle modal, status dropdown, and Delete confirmation.
- **Flow:**
  1. `frontend/src/pages/vehicles/VehiclesPage.jsx` → `frontend/src/api/vehicleApi.js` (`getAll`, `getAvailable`, `create`, `update`, `updateStatus`, `remove`)
  2. `GET/POST http://localhost:8080/vehicles`, `GET http://localhost:8080/vehicles/available`, `PUT http://localhost:8080/vehicles/{vehicleNumber}/status?status=...`
  3. **API Gateway** (`JwtFilter`) → `VEHICLE-SERVICE` (`8082`)
  4. `VehicleController.java` → `VehicleService.java` (`getAllVehicles`, `getAvailableVehicles`, `addVehicle`, `updateVehicle`, `updateVehicleStatus`, `deleteVehicle`)
  5. `VehicleRepository.java` (`findAll`, `findByStatusIgnoreCase`, `findByVehicleNumber`, `save`, `delete`)
  6. **MySQL Table:** `driveease_db.vehicles` (`id`, `vehicle_number`, `type`, `manufacturer`, `model`, `fuel_type`, `seating_capacity`, `daily_rate`, `status`, `updated_at`)

### D. Bookings & Rental Operations (`BookingsPage.jsx`)
- **Displays:** Bookings table (`id`, `customerName`, `customerPhone`, `vehicleNumber`, `pickupLocation`, `startDate`–`endDate`, `totalAmount`, `status`), Create Booking modal (populated from `GET /vehicles/available` and `GET /customers`), Start Rental (`ACTIVE`), Complete Rental (`COMPLETED`), and Cancel Booking (`CANCELLED`).
- **Flow:**
  1. `frontend/src/pages/bookings/BookingsPage.jsx` → `frontend/src/api/bookingApi.js` (`getAll`, `create`, `startRental`, `completeRental`, `cancel`)
  2. `GET/POST http://localhost:8080/bookings`, `PUT http://localhost:8080/bookings/{id}/start`, `PUT http://localhost:8080/bookings/{id}/complete`, `DELETE http://localhost:8080/bookings/{id}`
  3. **API Gateway** (`JwtFilter`) → `BOOKING-SERVICE` (`8083`)
  4. `BookingController.java` → `BookingService.java` → `BookingRepository.java` (`findAllByOrderByIdDesc`, `findByVehicleNumberAndStatusIn`, `save`)
  5. **Inter-service Feign Sync:** `BookingService` calls `VehicleClient.java` (`@FeignClient(name = "VEHICLE-SERVICE")`) → `PUT /vehicles/{vehicleNumber}/status?status=BOOKED` (or `AVAILABLE` on cancel/complete when no other active booking exists).
  6. **MySQL Table:** `driveease_db.bookings` (plus `driveease_db.customers` and `driveease_db.vehicles`)

### E. Maintenance, Customers, Analytics & Notifications
- **Maintenance (`MaintenancePage.jsx`):** `maintenanceApi.js` → `GET/POST /maintenance` → `MaintenanceController.java` → `MaintenanceRepository.java` → **`driveease_db.maintenance_records`**.
- **Customers (`CustomersPage.jsx`):** `customerApi.js` → `GET/POST/PUT/DELETE /customers` → `CustomerController.java` → `CustomerRepository.java` → **`driveease_db.customers`**.
- **Analytics (`AnalyticsPage.jsx`) & Notifications (`NotificationsPage.jsx`):** Both call `analyticsApi.fetchOperationalSnapshot()` and compute reports/alerts strictly from real MySQL records.

---

## 4. How to Verify Data in MySQL Workbench

Run these exact SQL queries in MySQL Workbench against **`driveease_db`**:

```sql
USE driveease_db;

-- 1. Check all vehicles currently shown on the website
SELECT id, vehicle_number, type, manufacturer, model, daily_rate, status
FROM vehicles
ORDER BY id DESC;

-- 2. Check all registered user accounts
SELECT id, username, role, LEFT(password, 15) AS bcrypt_hash_prefix
FROM users
ORDER BY id DESC;

-- 3. Check all bookings and their statuses
SELECT id, customer_name, vehicle_number, pickup_location, start_date, end_date, total_amount, status
FROM bookings
ORDER BY id DESC;
```

---

## 5. How to Prove to Faculty That Data Is Real (Live Test)

1. **Add a Vehicle on the Website:**
   - Go to **Fleet Management** (`http://localhost:5173/vehicles`) → Click **Add Vehicle** → Enter e.g. `KA03ZZ9999`, `Sedan`, `Honda`, `City`, `Petrol`, `5`, `2400` → Save.
   - Run `SELECT * FROM driveease_db.vehicles WHERE vehicle_number = 'KA03ZZ9999';` in MySQL Workbench — the new row appears immediately.
2. **Book the Vehicle:**
   - Go to **Bookings** (`http://localhost:5173/bookings`) → Click **New Booking** → Select `KA03ZZ9999` → Submit.
   - Refresh **Fleet Management** (`F5`): `KA03ZZ9999` now shows `BOOKED`, and in MySQL Workbench `status` is `'BOOKED'`.
3. **Cancel the Booking:**
   - Click **Cancel** on that booking in **Bookings**.
   - In MySQL Workbench: `bookings.status` becomes `'CANCELLED'` (history preserved) and `vehicles.status` returns to `'AVAILABLE'`.
