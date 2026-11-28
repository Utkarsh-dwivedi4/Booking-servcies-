# DriveEase — Live Database Demo Guide (Frontend + Backend + MySQL)

This guide shows **exact beginner-friendly steps** to demonstrate live MySQL persistence from the React frontend (`http://localhost:5173`) through the API Gateway (`http://localhost:8080`) and Spring Boot microservices.

---

## 1. Exact MySQL Database & Tables Used

All microservices connect to **`driveease_db`** on `localhost:3306`:

| Feature | MySQL Table | Key Columns |
|---|---|---|
| **Registered Accounts** | `driveease_db.users` | `id`, `username`, `password` (BCrypt hash), `role` |
| **Customer Directory** | `driveease_db.customers` | `id`, `name`, `phone`, `email`, `city`, `address`, `license_number`, `created_at` |
| **Vehicles** | `driveease_db.vehicles` | `id`, `vehicle_number`, `type`, `manufacturer`, `model`, `fuel_type`, `seating_capacity`, `daily_rate`, `status`, `updated_at` |
| **Bookings** | `driveease_db.bookings` | `id`, `customer_id`, `customer_name`, `customer_phone`, `pickup_location`, `vehicle_number`, `start_date`, `end_date`, `total_amount`, `status` |
| **Maintenance** | `driveease_db.maintenance_records` | `id`, `vehicle_number`, `service_type`, `service_center`, `cost`, `scheduled_date`, `status` |

---

## 2. Live Demo Part A — Register a New Account & Verify in MySQL

1. Open **http://localhost:5173** in your browser (if already signed in, click your profile in the top-right → **Sign Out**).
2. Click the **Register** tab.
3. Enter:
   - **Username:** `demo_customer`
   - **Password:** `Demo@1234`
4. Click **Create Account**.
5. **Verify in MySQL Workbench:**
   ```sql
   SELECT id, username, role, LEFT(password, 15) AS bcrypt_prefix
   FROM driveease_db.users
   WHERE username = 'demo_customer';
   ```
   - Proves the account was saved in MySQL with a BCrypt password hash (never plain text).
6. **Verify in Frontend (Admin View):**
   - Sign out, sign in as **`admin` / `1234`**, and open **Customers** (`http://localhost:5173/customers`).
   - Scroll to **Registered Accounts (MySQL Users)** — `demo_customer` appears immediately (with password hashes omitted). Refresh (`F5`) to prove it persists.

---

## 3. Live Demo Part B — Add a Customer in Customer Directory

1. Stay on **Customers** (`http://localhost:5173/customers`).
2. Click **Add Customer**.
3. Enter **Full Name:** `Demo Customer`, **Phone:** `9876543210`, **Email:** `demo.customer@example.in`, **City:** `Pune`.
4. Click **Save Customer**.
5. **Verify in MySQL Workbench:**
   ```sql
   SELECT id, name, phone, email, city
   FROM driveease_db.customers
   ORDER BY id DESC;
   ```
6. Refresh (`F5`) — `Demo Customer` remains in the table.

---

## 4. Live Demo Part C — Add a Vehicle & Verify in MySQL

1. Open **Fleet Management** (`http://localhost:5173/vehicles`).
2. Click **Add Vehicle**.
3. Enter **Registration No.:** `KA03ZZ9999`, **Category:** `Sedan`, **Manufacturer:** `Honda`, **Model:** `City`, **Fuel Type:** `Petrol`, **Seating:** `5`, **Daily Rate:** `2400`.
4. Click **Save Vehicle**.
5. **Verify in MySQL Workbench:**
   ```sql
   SELECT id, vehicle_number, type, manufacturer, model, daily_rate, status
   FROM driveease_db.vehicles
   WHERE vehicle_number = 'KA03ZZ9999';
   ```
   - Shows `status = 'AVAILABLE'`.
   - Refresh (`F5`) on the website — `KA03ZZ9999` remains visible.
   - *(Tip: If you insert or edit a row directly in `driveease_db.vehicles` in MySQL Workbench and switch back to the browser tab, the page automatically refreshes on window focus!)*

---

## 5. Live Demo Part D — Create & Cancel a Booking (Live Vehicle Status Sync)

1. Open **Bookings** (`http://localhost:5173/bookings`).
2. Click **New Booking**.
3. Select **Customer:** `Demo Customer` (or enter details), **Pickup Location:** `Pune`, **Vehicle:** `KA03ZZ9999`, choose dates, click **Confirm Booking**.
4. **Verify in MySQL Workbench:**
   ```sql
   SELECT id, customer_name, vehicle_number, pickup_location, total_amount, status
   FROM driveease_db.bookings
   ORDER BY id DESC LIMIT 3;

   SELECT vehicle_number, status FROM driveease_db.vehicles WHERE vehicle_number = 'KA03ZZ9999';
   ```
   - Booking has `status = 'CONFIRMED'` and `KA03ZZ9999` has `status = 'BOOKED'`.
   - Open **Vehicle Availability** (`http://localhost:5173/availability`) — `KA03ZZ9999` is no longer listed as available.
5. **Cancel the Booking:**
   - Return to **Bookings**, click the **Cancel** icon on that booking, and confirm.
   - Re-run the two SQL queries above:
     - Booking row is preserved with `status = 'CANCELLED'`.
     - `KA03ZZ9999` returns to `status = 'AVAILABLE'` (when no other active booking exists for it).
