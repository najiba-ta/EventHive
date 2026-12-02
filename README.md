# EventHive

A backend API for managing events and handling ticket bookings.

EventHive lets organizers create and manage events, while users can browse available events and book tickets. I built the backend with Node.js, TypeScript, Express and PostgreSQL, with JWT-based authentication and separate permissions for organizers and attendees.

**Live API:** https://eventhive-jyo1.onrender.com

**Repository:** https://github.com/najiba-ta/EventHive

---

## What the API does

The project covers the main flow of an event booking system:

- Users can register and log in as an attendee or organizer.
- Organizers can create events and manage their own events.
- Anyone can browse events and view event details.
- Attendees can book tickets for an event.
- Users can view their own bookings and cancel confirmed bookings.
- Seat availability is updated when bookings are created or cancelled.
- Organizers cannot manage events belonging to other organizers.

## Tech stack

| Technology | Purpose |
|---|---|
| Node.js | Runtime |
| TypeScript | Type safety |
| Express 5 | API and routing |
| PostgreSQL | Database |
| `pg` | Database queries and transactions |
| bcrypt | Password hashing |
| JWT | Authentication |

I used the native PostgreSQL driver (`pg`) and parameterized SQL queries instead of an ORM.

## API routes

All routes use the `/api/v1` prefix.

### Auth

| Method | Route | Description |
|---|---|---|
| POST | `/api/v1/auth/signup` | Create an account |
| POST | `/api/v1/auth/login` | Login and receive a token |

### Events

| Method | Route | Access |
|---|---|---|
| POST | `/api/v1/events` | Organizer |
| GET | `/api/v1/events` | Public |
| GET | `/api/v1/events/:id` | Public |
| PATCH | `/api/v1/events/:id` | Event owner |
| DELETE | `/api/v1/events/:id` | Event owner |

### Bookings

| Method | Route | Access |
|---|---|---|
| POST | `/api/v1/bookings` | Authenticated user |
| GET | `/api/v1/bookings` | Authenticated user |
| PATCH | `/api/v1/bookings/:id/cancel` | Booking owner |

For protected routes, send the JWT token in the `Authorization` header.

```http
Authorization: Bearer your_token
```

## Running the project locally

### Requirements

- Node.js 22 or later
- PostgreSQL database
- npm

### Setup

Clone the repository:

```bash
git clone https://github.com/najiba-ta/EventHive.git
cd EventHive
```

Install the dependencies:

```bash
npm install
```

Create a `.env` file in the root directory. Use `.env.example` as a reference and add your own database connection string and JWT secret.

```env
PORT=8000
DATABASE_URL=your_database_url
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=1d
```

Make sure the database schema is set up before running the server.

### Run locally

Start the development server:

```bash
npm run dev
```

Build the TypeScript code:

```bash
npm run build
```

Start the built application:

```bash
npm run start
```

## Database structure

The database has three main tables:

- **users** – Stores account details, hashed passwords and user roles.
- **events** – Stores event information, seat counts, prices and organizer references.
- **bookings** – Stores ticket booking records, booking status and total price.

Booking and cancellation operations use database transactions to keep seat availability consistent.

## Testing

I tested the API using Postman against the deployed server.

The tests covered user registration and login, event creation and retrieval, updating and deleting events, ticket booking, retrieving bookings and cancelling bookings.

I also tested concurrent booking and cancellation requests to check that seat availability was not incorrectly updated when multiple requests were processed at the same time.

The automated tests completed successfully during development.

## Deployment

The application is deployed on Render, and the PostgreSQL database is hosted on Neon.

- Application hosting: Render
- Database hosting: Neon PostgreSQL

## Interview Audio

https://drive.google.com/file/d/1fVf_XZ5cbNWd2pew3k4p4Za3u4EbD4D4/view?usp=sharing

---

Built as a backend development assignment.
