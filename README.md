# EventHive API

EventHive is a modular RESTful backend API for managing community events, ticket bookings with seat inventory tracking, and role-based event organization. Built with Node.js, TypeScript (strict mode), Express 5, and PostgreSQL using parameterized raw SQL queries (`pg.Pool`).

## Links

- **Live Deployment URL:** `https://your-eventhive-api.onrender.com` *(replace after deploying)*
- **Technical Interview Video:** `https://drive.google.com/...` *(replace with your public Google Drive or Unlisted YouTube link)*

---

## Features

- **Authentication & RBAC:** User registration and login with `bcrypt` password hashing (10 salt rounds), stateless JWT authentication (`{ id, role }`), and role-based access control for `attendee` and `organizer` accounts.
- **Event Management:** Organizers can create, update, and delete their own events. All events are publicly browsable and searchable (case-insensitive `ILIKE` on title and description).
- **Seat Inventory & Concurrency Safety:** Ticket bookings and cancellations run inside PostgreSQL transactions with row-level locking (`SELECT ... FOR UPDATE`) to prevent overselling and double-cancellation seat restoration.
- **Database-Level Integrity:** Enforced via PostgreSQL `PRIMARY KEY`, `UNIQUE`, `NOT NULL`, `CHECK`, and `FOREIGN KEY` (`ON DELETE CASCADE`) constraints in `sql/schema.sql`.
- **Validation & Centralized Error Handling:** Zod request validation middleware, custom `AppError`, and a 4-parameter Express error handler that returns consistent JSON errors without leaking stack traces or raw SQL errors.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js (22.x / 24.x LTS) |
| Language | TypeScript (`strict: true`) |
| Web Framework | Express 5 |
| Database | PostgreSQL (NeonDB) via native `pg` (`Pool`) — no ORM |
| Password Hashing | `bcrypt` (10 salt rounds) |
| Authentication | `jsonwebtoken` (JWT) |
| Validation | `zod` |
| Environment Config | `dotenv` |

---

## Architecture & Folder Structure

The project uses a feature-based layered architecture (**Routes → Controllers → Services → Repositories**):

```text
EventHive/
├── .env.example
├── .gitignore
├── package.json
├── tsconfig.json
├── README.md
├── sql/
│   └── schema.sql
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   ├── error.middleware.ts
    │   └── validate.middleware.ts
    ├── types/
    │   ├── express.d.ts
    │   └── index.ts
    ├── utils/
    │   └── AppError.ts
    └── modules/
        ├── auth/
        │   ├── auth.routes.ts
        │   ├── auth.controller.ts
        │   ├── auth.service.ts
        │   ├── auth.repository.ts
        │   └── auth.validation.ts
        ├── event/
        │   ├── event.routes.ts
        │   ├── event.controller.ts
        │   ├── event.service.ts
        │   ├── event.repository.ts
        │   └── event.validation.ts
        └── booking/
            ├── booking.routes.ts
            ├── booking.controller.ts
            ├── booking.service.ts
            ├── booking.repository.ts
            └── booking.validation.ts
```

- **Routes:** Define HTTP paths and attach authentication, authorization, and Zod validation middlewares.
- **Controllers:** Read validated inputs from `req`, call service functions, and send the HTTP response.
- **Services:** Enforce business rules (ownership checks, seat math, past-event checks, transactions, and row locking).
- **Repositories:** Execute parameterized raw SQL queries (`$1, $2, ...`) against PostgreSQL.

---

## Getting Started

### Prerequisites

- Node.js `22.x` or `24.x`
- npm
- A PostgreSQL database (recommended: [NeonDB](https://neon.tech))

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/yourusername/eventhive-api.git
cd eventhive-api
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your own values (never commit `.env`):

```bash
cp .env.example .env
```

`.env.example`:

```env
PORT=8000
DATABASE_URL=postgresql://username:password@ep-example.us-east-2.aws.neon.tech/eventhive?sslmode=require
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
```

| Variable | Required | Description |
|---|---|---|
| `PORT` | No (default `5000`) | Port the Express server listens on |
| `DATABASE_URL` | Yes | PostgreSQL / NeonDB connection string |
| `JWT_SECRET` | Yes | Secret key used to sign and verify JWTs |
| `JWT_EXPIRES_IN` | No (default `7d`) | JWT expiration duration (e.g., `7d`, `24h`) |

### 3. Set Up NeonDB & Apply the Database Schema

1. Create a project and database in **NeonDB** and copy your PostgreSQL connection string into `DATABASE_URL` inside `.env`.
2. Open the **Neon SQL Editor** for your database.
3. Paste the full contents of [`sql/schema.sql`](./sql/schema.sql) and run it.

This creates the 3 required tables (`users`, `events`, `bookings`) with all constraints (`CHECK`, `UNIQUE`, `NOT NULL`, foreign keys with `ON DELETE CASCADE` on `bookings.event_id`) and supporting indexes.

---

## Running the Application

Available `package.json` scripts:

| Command | Script | Purpose |
|---|---|---|
| `npm run dev` | `tsx watch src/server.ts` | Run the API in development mode with live reload |
| `npm run typecheck` | `tsc --noEmit` | Verify strict TypeScript types without emitting files |
| `npm run build` | `tsc` | Compile TypeScript (`src/`) to JavaScript (`dist/`) |
| `npm start` | `node dist/server.js` | Run the compiled production server |

### Development Mode

```bash
npm run dev
```

### Build & Production Mode

```bash
npm run typecheck
npm run build
npm start
```

---

## Authentication & Authorization Rules

- **JWT Payload:** `{ "id": <user_id>, "role": "<attendee|organizer>" }`
- **Authorization Header:** All protected endpoints accept both formats:
  - `Authorization: Bearer <JWT_TOKEN>`
  - `Authorization: <JWT_TOKEN>`
- **Status Codes for Auth:**
  - Missing, malformed, invalid, or expired token → `401 Unauthorized`
  - Valid token with insufficient role or non-owner access → `403 Forbidden`
- **Resource Lookup Order:** On endpoints targeting a resource `:id`, the server verifies resource existence first (`404 Not Found`) before checking ownership/permission (`403 Forbidden`).
- **Role Permissions:**
  - `attendee`: Register, log in, browse/search events, book tickets, view own bookings, cancel own bookings.
  - `organizer`: All attendee permissions (except booking their own events, which returns `403`), plus creating, updating, and deleting their own events.

---

## API Endpoints Documentation (10 Endpoints)

Base URL: `http://localhost:8000` (or your configured `PORT` / deployed URL).

### Authentication Module

#### 1. User Registration
- **Endpoint:** `POST /api/v1/auth/signup`
- **Access:** Public
- **Notes:** `role` is optional and defaults to `"attendee"`. Only `"attendee"` and `"organizer"` are accepted. Passwords are hashed with `bcrypt` (10 salt rounds) and never returned.

**Request Body:**
```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Error Cases:** `400` validation failure · `409` email already registered

---

#### 2. User Login
- **Endpoint:** `POST /api/v1/auth/login`
- **Access:** Public
- **Notes:** Uses the exact same `401` error message (`"Invalid email or password"`) for both unknown emails and wrong passwords.

**Request Body:**
```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Error Cases:** `400` validation failure · `401` invalid email or password

---

### Events Module

#### 3. Create Event
- **Endpoint:** `POST /api/v1/events`
- **Access:** Protected (`organizer` role only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` or `Authorization: <JWT_TOKEN>`
- **Notes:** `organizer_id` is taken strictly from `req.user.id`. `available_seats` is initialized equal to `total_seats`.

**Request Body:**
```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Error Cases:** `400` validation failure · `401` missing/invalid token · `403` caller is not an organizer

---

#### 4. Get All Events (With Optional Search)
- **Endpoint:** `GET /api/v1/events` or `GET /api/v1/events?search=TypeScript`
- **Access:** Public
- **Query Parameters:** `search` (optional) — case-insensitive partial match (`ILIKE`) against `title` or `description`. Ordered by `created_at` descending (newest first). Returns `"data": []` when empty.

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

---

#### 5. Get Single Event by ID
- **Endpoint:** `GET /api/v1/events/:id`
- **Access:** Public

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Error Cases:** `400` invalid ID · `404` event not found

---

#### 6. Update Event
- **Endpoint:** `PATCH /api/v1/events/:id`
- **Access:** Protected (owning `organizer` only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` or `Authorization: <JWT_TOKEN>`
- **Updatable Fields (at least one required):** `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`
- **Business Rules:**
  - Only provided fields are updated via a safe parameterized dynamic `SET` query; `updated_at` is refreshed automatically.
  - When `total_seats` is updated, `available_seats = new_total_seats - confirmed_tickets_sold`. If negative, returns `400`.
  - When `total_seats` is omitted, `available_seats` remains unchanged.
  - Changing `price` affects only future bookings; existing bookings keep their original `total_price`.

**Request Body:**
```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Error Cases:** `400` validation failure / empty body / `total_seats` below confirmed sold tickets · `401` · `403` not the owner · `404` event not found

---

#### 7. Delete Event
- **Endpoint:** `DELETE /api/v1/events/:id`
- **Access:** Protected (owning `organizer` only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` or `Authorization: <JWT_TOKEN>`
- **Business Rules:** Blocked with `400` if the event has any bookings with `status = 'confirmed'`. Otherwise deletes the event and cascades deletion to any cancelled bookings.

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Error Cases:** `400` invalid ID / event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

### Bookings Module

#### 8. Book Event Tickets
- **Endpoint:** `POST /api/v1/bookings`
- **Access:** Protected (`attendee` or `organizer`)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` or `Authorization: <JWT_TOKEN>`
- **Business Rules:** Runs inside a transaction with `SELECT ... FOR UPDATE` on the event row. Rejects missing events (`404`), organizers booking their own events (`403`), past events (`400`), and insufficient seats (`400`). Calculates `total_price = event.price * tickets_booked` server-side, decrements `available_seats`, refreshes `events.updated_at`, and creates a `confirmed` booking.

**Request Body:**
```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Success Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Error Cases:** `400` validation failure / insufficient seats / past event · `401` · `403` organizer booking own event · `404` event not found

---

#### 9. Get User Bookings
- **Endpoint:** `GET /api/v1/bookings`
- **Access:** Protected (any authenticated user)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` or `Authorization: <JWT_TOKEN>`
- **Notes:** Returns only bookings belonging to `req.user.id`, ordered newest first, with nested event details. Returns `"data": []` when empty.

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

**Error Cases:** `401` missing/invalid token

---

#### 10. Cancel Booking
- **Endpoint:** `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Protected (booking owner only)
- **Headers:** `Authorization: Bearer <JWT_TOKEN>` or `Authorization: <JWT_TOKEN>`
- **Business Rules:** Runs inside a transaction locking the booking row (`FOR UPDATE`) so concurrent cancel requests cannot restore seats twice. Checks existence (`404`), ownership (`403`), already cancelled (`409`), and past event date (`400`), then sets `status = 'cancelled'`, adds `tickets_booked` back to `events.available_seats`, and refreshes `updated_at` on both rows.

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Error Cases:** `400` invalid ID / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

---

## Response Patterns & Error Handling

### Standard Success Response
```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

### Standard Validation Error Response (`400`)
```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    {
      "field": "tickets_booked",
      "message": "Must be at least 1"
    }
  ]
}
```

### Standard Business-Rule Error Response
```json
{
  "success": false,
  "message": "Insufficient available seats for this event"
}
```

### HTTP Status Codes Reference

| Status Code | Meaning |
|---|---|
| `200 OK` | Successful `GET`, `PATCH`, or `DELETE` request |
| `201 Created` | Successful `POST` request creating a user, event, or booking |
| `400 Bad Request` | Validation error, invalid ID/body, insufficient seats, past event, `total_seats` below sold count, or deleting an event with confirmed bookings |
| `401 Unauthorized` | Missing, malformed, expired, or invalid JWT token, or invalid login credentials |
| `403 Forbidden` | Valid token with insufficient role, organizer booking own event, or modifying another user's resource |
| `404 Not Found` | Requested event, booking, or route does not exist |
| `409 Conflict` | Duplicate email on signup, or cancelling an already cancelled booking |
| `500 Internal Server Error` | Unexpected server error (stack traces and raw SQL errors are never exposed) |

---

## Deployment Preparation (Render + NeonDB)

Follow these steps when you are ready to deploy your backend:

### 1. Prepare NeonDB (Production Database)
1. Ensure your NeonDB project is created and [`sql/schema.sql`](./sql/schema.sql) has been executed in the Neon SQL Editor.
2. Copy the pooled connection string from Neon (with SSL enabled, e.g. `?sslmode=require`).

### 2. Push Your Code to GitHub
1. Confirm `.env` is **not** tracked (`git status` should not list `.env`; it is ignored by `.gitignore`).
2. Confirm `npm run typecheck` and `npm run build` succeed locally with zero errors.
3. Push your repository to a **public** GitHub repository with meaningful commits.

### 3. Deploy Web Service on Render
1. In the Render dashboard, click **New → Web Service** and connect your GitHub repository.
2. Configure the service settings:
   - **Environment / Runtime:** `Node`
   - **Node Version:** `22` or `24` (set `NODE_VERSION=22` or `24` in Environment Variables if needed)
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
3. Add the required **Environment Variables** in Render (do not commit them to Git):
   - `DATABASE_URL` = your NeonDB connection string
   - `JWT_SECRET` = a strong random production secret (e.g., generated with `openssl rand -hex 32`)
   - `JWT_EXPIRES_IN` = `7d`
   - *(Note: Render automatically injects `PORT`, which `src/config/env.ts` reads directly.)*
4. Click **Create Web Service** and wait for the deploy logs to show:
   - `Connected to PostgreSQL successfully`
   - `EventHive API server running on port ...`

### 4. Post-Deployment Verification
1. Test `GET https://your-service.onrender.com/api/v1/events` in a browser or incognito window — it should return `200 OK` with `{ "success": true, "message": "Events retrieved successfully", "data": [...] }`.
2. Update the **Live Deployment URL** and **Technical Interview Video** links at the top of this `README.md`.
