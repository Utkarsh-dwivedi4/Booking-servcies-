# DriveEase Fleet Operations Platform

Full-stack commercial fleet & rental operations platform built on the existing **SOA PROJECT** Spring Boot microservices (`eureka-server`, `api-gateway`, `auth-service`, `vehicle-service`, `booking-service`), MySQL 8 (`driveease_db`), and a React + Vite frontend (`frontend/`).

## Architecture & Ports

| Service | Application Name | Port | Database |
| :--- | :--- | :---: | :--- |
| Service Registry | `EUREKA-SERVER` | `8761` | — |
| API Gateway | `API-GATEWAY` | `8080` | — |
| Auth Service | `AUTH-SERVICE` | `8081` | `driveease_db` (`users`) |
| Vehicle & Maintenance Service | `VEHICLE-SERVICE` | `8082` | `driveease_db` (`vehicles`, `maintenance_records`) |
| Booking & Customer Service | `BOOKING-SERVICE` | `8083` | `driveease_db` (`bookings`, `customers`) |
| React Frontend | `driveease-frontend` | `5173` | Communicates only via `http://localhost:8080` |

## Database Setup (MySQL 8)

1. Run `database/schema.sql` against your local MySQL 8 instance (`localhost:3306`, schema `driveease_db`).
2. Copy `.env.example` to `.env` in the project root and set your local `DB_PASSWORD`:
   ```powershell
   copy .env.example .env
   ```

## Backend Startup Order

Start each Spring Boot service from the project root in separate terminals in this order:

1. **Eureka Server**
   ```powershell
   cd eureka-server && .\mvnw.cmd spring-boot:run
   ```
2. **Auth Service**
   ```powershell
   cd auth-service && .\mvnw.cmd spring-boot:run
   ```
3. **Vehicle Service**
   ```powershell
   cd vehicle-service && .\mvnw.cmd spring-boot:run
   ```
4. **Booking Service**
   ```powershell
   cd booking-service && .\mvnw.cmd spring-boot:run
   ```
5. **API Gateway**
   ```powershell
   cd api-gateway && .\mvnw.cmd spring-boot:run
   ```

## Frontend Installation & Startup

```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## API Reference (via API Gateway `http://localhost:8080`)

### Auth (`/auth/**` — public)
- `POST /auth/login` — Authenticate with `{ "username", "password" }` -> returns `{ token, username, role, message }`
- `POST /auth/register` — Register a new user `{ "username", "password" }`
- `GET /auth/me` — Validate Bearer JWT and return `{ username, role }`

### Vehicles (`/vehicles/**` — JWT required)
- `GET /vehicles` — List all vehicles
- `GET /vehicles/available` — List vehicles with status `AVAILABLE`
- `GET /vehicles/{id}` — Vehicle details by ID
- `GET /vehicles/number/{vehicleNumber}` — Vehicle details by plate number
- `POST /vehicles` — Add a vehicle
- `PUT /vehicles/{id}` — Update vehicle details
- `PUT /vehicles/{vehicleNumber}/status?status=AVAILABLE|BOOKED|MAINTENANCE` — Update status
- `DELETE /vehicles/{id}` — Delete non-booked vehicle

### Maintenance (`/maintenance/**` — JWT required)
- `GET /maintenance` — List all maintenance records
- `GET /maintenance/vehicle/{vehicleNumber}` — Service history for a vehicle
- `POST /maintenance` — Create/schedule maintenance (marks vehicle `MAINTENANCE` when `IN_PROGRESS`)
- `PUT /maintenance/{id}/status?status=SCHEDULED|IN_PROGRESS|COMPLETED|CANCELLED` — Update status and sync vehicle availability
- `DELETE /maintenance/{id}` — Delete maintenance record

### Bookings (`/bookings/**` — JWT required)
- `GET /bookings` — List all bookings
- `GET /bookings/{id}` — Booking details by ID
- `POST /bookings` — Create booking (checks availability, date overlaps, assigns vehicle, marks vehicle `BOOKED`)
- `PUT /bookings/{id}/start` — Transition `CONFIRMED` -> `ACTIVE`
- `PUT /bookings/{id}/complete` — Transition `CONFIRMED`/`ACTIVE` -> `COMPLETED` and release vehicle to `AVAILABLE`
- `DELETE /bookings/{id}` (or `PUT /bookings/{id}/cancel`) — Soft-cancel booking (`CANCELLED`) and release vehicle to `AVAILABLE`

### Customers (`/customers/**` — JWT required)
- `GET /customers` — List all customers
- `GET /customers/{id}` — Customer details
- `GET /customers/{id}/bookings` — Customer booking history
- `POST /customers` — Create customer
- `PUT /customers/{id}` — Update customer
- `DELETE /customers/{id}` — Delete customer (blocked if active/confirmed bookings exist)

## Testing

- Unit/context tests per backend service: `.\mvnw.cmd test`
- Production frontend build: `cd frontend && npm run build`

## Known Limitations
- Live GPS telematics and real-time vehicle coordinates are not connected (the UI explicitly displays that live GPS tracking is unavailable).
- Existing booking row `#4` (`Utkarsh`) created prior to date/rate columns has `NULL` for `start_date`, `end_date`, and `total_amount` until new bookings with dates and daily rates are created.
