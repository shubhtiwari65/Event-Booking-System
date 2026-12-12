# Stubly: Event Ticket Booking System

A full-stack ticket booking app built test-first for the Incubyte TDD kata. Users browse and search upcoming concerts, conferences, sports and theatre, book tickets and cancel them before the event starts. Admins create, edit and delete events and add seats.

![Events page](docs/screenshots/02-events.png)

- **Backend:** Node.js, TypeScript, Express 5, PostgreSQL (`pg`, plain SQL migrations), JWT auth, Zod validation
- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, TanStack Query
- **Tests:** Vitest + Supertest against a real PostgreSQL test database (backend); Vitest + Testing Library (frontend)
- **Result:** 139 tests (105 backend, 34 frontend). Backend coverage is 96% of lines. See the [test report](docs/test-report.md).

## Contents

1. [Features](#features)
2. [Running it locally](#running-it-locally)
3. [Running the tests](#running-the-tests)
4. [API reference](#api-reference)
5. [Business rules and how they are enforced](#business-rules-and-how-they-are-enforced)
6. [Architecture](#architecture)
7. [Screenshots](#screenshots)
8. [My AI Usage](#my-ai-usage)

## Features

- Register and log in. Sessions use JWT bearer tokens, and an expired token logs the user out.
- Browse upcoming events as ticket cards, soonest first.
- Search by name, venue, category, date range and price range. Filters combine.
- Book any number of tickets from 1 up to the seats available. The total price shows live, and the Book button is disabled when an event is sold out or has started.
- My Bookings lists every booking with its status. Cancel appears only on bookings that can still be cancelled.
- The admin console lets admins create, edit and delete events and add seats, with clear errors such as duplicate event codes.
- The layout is responsive down to 390px wide, with keyboard focus styles and reduced-motion support.

## Running it locally

### Prerequisites

- Node.js 20+ (developed on Node 22)
- PostgreSQL 14+, either through Docker (recommended) or a local install

### 1. Start PostgreSQL

**With Docker** (creates both `event_booking` and `event_booking_test`):

```bash
docker compose up -d db
```

**Without Docker:** with a local Postgres whose user is `postgres` and password is `postgres`:

```bash
createdb -U postgres event_booking
createdb -U postgres event_booking_test
```

### 2. Backend API (http://localhost:4000)

```bash
cd backend
cp .env.example .env      # adjust DATABASE_URL / JWT_SECRET if needed
npm install
npm run seed              # runs migrations, creates the admin, a demo user and sample events
npm run dev
```

### 3. Frontend (http://localhost:5173)

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Vite proxies `/api` to the API on port 4000, so no CORS setup is needed in development.

### Demo accounts (created by `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `Admin@12345` |
| User | `user@example.com` | `User@12345` |

Public registration always creates regular users. Admins come only from the seed script, through `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`.

### Environment variables (`backend/.env`)

| Variable | Purpose | Default |
|---|---|---|
| `PORT` | API port | `4000` |
| `DATABASE_URL` | Development database | `postgres://postgres:postgres@localhost:5432/event_booking` |
| `TEST_DATABASE_URL` | Database the test suite truncates and reuses | `.../event_booking_test` |
| `JWT_SECRET` | Token signing secret. **Change it in any real deployment** | dev value |
| `JWT_EXPIRES_IN` | Token lifetime | `1d` |
| `CORS_ORIGIN` | Allowed browser origin(s), comma-separated | `http://localhost:5173` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Admin created by the seed script | see `.env.example` |

## Running the tests

```bash
cd backend  && npm test              # 105 tests, needs the event_booking_test database
cd frontend && npm test              # 34 tests, no server needed
npm run test:report                  # from the repo root: both suites with coverage → docs/test-report.md
```

GitHub Actions runs both suites (with a PostgreSQL 16 service container for backend integration tests) plus TypeScript checks and the production Vite build via [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

The backend suite runs migrations on the test database automatically. Each test truncates the tables first, so tests are independent. The suite includes concurrency tests: 15 simultaneous bookings for 10 seats must sell exactly 10, and three simultaneous cancellations must release seats only once.

## API reference

Every route except auth requires `Authorization: Bearer <token>`. Errors always use this shape:

```json
{ "error": { "code": "INSUFFICIENT_SEATS", "message": "Only 5 seat(s) available, but 6 requested" } }
```

| Method & path | Access | Body / query | Success |
|---|---|---|---|
| `POST /api/auth/register` | Public | `{ name, email, password }` (password ≥ 8 chars) | `201 { token, user }` |
| `POST /api/auth/login` | Public | `{ email, password }` | `200 { token, user }` |
| `GET /api/events` | User | – | `200` upcoming events, soonest first |
| `GET /api/events/search` | User | `name, venue, category, from, to, minPrice, maxPrice` | `200` matching events |
| `GET /api/events/:id` | User | – | `200` event |
| `POST /api/events` | Admin | `{ code, name, venue, category, startsAt, price, seatsAvailable }` | `201` event |
| `PUT /api/events/:id` | Admin | any subset of the fields above | `200` event |
| `DELETE /api/events/:id` | Admin | – | `204` |
| `POST /api/events/:id/add-seats` | Admin | `{ seats }` (whole number ≥ 1) | `200` event |
| `POST /api/events/:id/book` | User | `{ tickets }` (whole number ≥ 1) | `201` booking |
| `GET /api/bookings/me` | User | – | `200` bookings with event details and `canCancel` |
| `POST /api/bookings/:id/cancel` | Booking owner | – | `200` cancelled booking |

Notes:
- `category` is one of `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE` and is case-insensitive.
- Search matches `name` and `venue` as case-insensitive partial text, and the price and date ranges are inclusive. Without `from`, search returns only upcoming events. Pass an earlier `from` to find past ones.
- `GET /api/events/:id` was added for completeness.

Status codes used: `400` validation or rule violation, `401` missing or invalid token, `403` wrong role or not the owner, `404` not found, `409` duplicate event code, duplicate email or booking already cancelled.

## Business rules and how they are enforced

| Rule | Implementation | Tests |
|---|---|---|
| Unique event code | Case-insensitive unique index `UPPER(code)`, a service pre-check, and a mapping of Postgres `23505` to `409 DUPLICATE_EVENT_CODE`. Updates may keep their own code | `events.crud.test.ts` |
| Ticket count is a whole number, at least 1 and at most the seats available | Zod rejects `0`, negatives, decimals, strings, `null` and missing values. The service checks against seats **inside the transaction**. Seats stay unchanged on failure | `bookings.book.test.ts` |
| No booking past events | `hasStarted(startsAt, clock)` with an injected `Clock`. Admins cannot create events in the past | unit and integration |
| Booking record | The row stores user, event, tickets, `unit_price` (a price snapshot), `total_price`, `booked_at` and `status`. Totals are computed in paise to avoid float drift | `booking.service.test.ts` |
| Cancellation | Owner only (admins too get 403), only before the event starts, never twice. Returns tickets to the event | `bookings.manage.test.ts` |
| No overselling | `SELECT … FOR UPDATE` locks the event row, so concurrent bookings run one at a time. Cancellation locks the booking and event rows | the concurrency tests |

## Architecture

```
event-booking/
├── backend/
│   ├── src/
│   │   ├── app.ts                 # Express app (HTTP wiring only)
│   │   ├── container.ts           # composition root: builds repositories → services
│   │   ├── server.ts              # migrate, then listen
│   │   ├── config/env.ts          # typed environment config
│   │   ├── db/                    # pg pool + transaction helper, migrations, seed
│   │   ├── errors/AppError.ts     # domain errors with HTTP status and code
│   │   ├── lib/                   # Clock, password hasher, JWT token service
│   │   ├── middleware/            # authenticate, requireAdmin, validate (Zod), errorHandler
│   │   └── modules/
│   │       ├── auth/              # schema · service · repository · routes
│   │       ├── events/            # schema · service · repository · routes
│   │       └── bookings/          # schema · service · repository · routes
│   └── tests/
│       ├── integration/           # Supertest against a real Postgres test DB
│       ├── unit/                  # services with in-memory doubles and a fixed clock
│       └── helpers/               # db reset, factories, global migration setup
├── frontend/
│   └── src/
│       ├── api/                   # fetch client (token, errors) + typed endpoints
│       ├── context/AuthContext    # session state, auto-logout on 401
│       ├── components/            # EventTicket, BookDialog, SearchFilters, EventForm, Modal…
│       ├── pages/                 # Login, Register, Events, MyBookings, AdminEvents
│       ├── lib/                   # availability rules, formatting
│       └── __tests__/
├── .github/workflows/ci.yml       # CI pipeline (typecheck, backend + Postgres tests, frontend tests & build)
├── docs/                          # screenshots and test report
├── prompts/                       # AI chat history (see My AI Usage)
└── docker-compose.yml
```

Design decisions:
- **Layering and SOLID.** Routes handle HTTP and validation, services hold the business rules, and repositories hold the SQL. Services receive their repositories, transaction runner and clock through their constructors (dependency inversion). That is why the booking rules can be unit-tested without a database.
- **Plain SQL over an ORM.** The rules that matter most (row locks, conditional checks inside one transaction, a case-insensitive unique index) are explicit and easy to review in SQL.
- **Injected clock.** Every time-dependent rule reads time from `Clock`, so tests are deterministic.
- **Frontend mirrors server rules but doesn't trust them.** The UI disables Book and Cancel up front for a good experience, but the API is the authority. Server errors are always shown to the user.

## Screenshots

| | |
|---|---|
| Login ![Login](docs/screenshots/01-login.png) | Events ![Events](docs/screenshots/02-events.png) |
| Search and filters ![Search](docs/screenshots/03-search.png) | Booking dialog ![Book](docs/screenshots/04-book-dialog.png) |
| Booking confirmed ![Booked](docs/screenshots/05-booked.png) | My bookings ![My bookings](docs/screenshots/06-my-bookings.png) |
| Admin console ![Admin](docs/screenshots/07-admin.png) | Admin: new event ![New event](docs/screenshots/08-admin-new-event.png) |
| Mobile events ![Mobile events](docs/screenshots/09-mobile-events.png) | Mobile bookings ![Mobile bookings](docs/screenshots/10-mobile-bookings.png) |

## My AI Usage

### Tools used

- **Claude (`claude.ai`)** for initial architecture planning, TDD red-green-refactor implementation, and Playwright UI inspection.
- **Gemini** for repository audit against requirements, GitHub Actions CI setup, and commit history verification.

Session records and export instructions are kept in [`prompts/`](prompts/).

### How I used it

1. **Planning.** Used AI to review the kata specification and structure the stack, PostgreSQL schema, SOLID service/repository layering, and order of TDD cycles (including edge cases like row-level locking, price snapshots, and case-insensitive event code uniqueness).
2. **TDD Implementation.** Built the backend and frontend in red → green → refactor cycles: writing and committing failing specs first, verifying they failed, implementing the minimal code to pass, and refactoring shared helpers (such as the DI container and `hasStarted` clock helper). Commits with AI assistance carry `Co-authored-by:` trailers.
3. **Debugging.** Diagnosed and fixed test and concurrency edge cases, including deterministic clock injection, Vitest `beforeEach` mock cleanup, and concurrent duplicate-registration race handling (`409 EMAIL_TAKEN`).
4. **UI & CI Review.** Verified desktop and mobile viewports with Playwright screenshots (fixing a horizontal overflow on 390px screens), generated the coverage report, and added a GitHub Actions CI pipeline.

### Reflection

- Writing tests before implementation kept every AI-assisted step verifiable: each spec defined expected behavior and HTTP/domain error contracts before production code was added.
- Reviewing generated tests and screenshots uncovered real issues that automated assertions alone missed, particularly the 390px mobile card overflow and concurrent registration race condition.
- Keeping plain SQL with explicit `SELECT ... FOR UPDATE` row locks and an injected `Clock` made the core concurrency and time-window rules straightforward to reason about and explain.

## Possible next steps

- Soft-delete or block deleting events that have confirmed bookings, instead of cascading
- Refresh tokens, and rate limiting on auth endpoints
- Pagination for event lists and bookings
- End-to-end browser tests (Playwright) in CI, and a deployment
