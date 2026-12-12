# Test report

Generated 2026-12-12T13:42:46.334Z by `npm run test:report` (Vitest with V8 coverage).

| Suite | Test files | Tests | Statements | Branches | Functions | Lines |
|---|---|---|---|---|---|---|
| Backend (Supertest, real PostgreSQL) | 10 passed (10) | 105 passed (105) | 95.79% | 84.47% | 98.09% | 96.50% |
| Frontend (Testing Library, jsdom) | 5 passed (5) | 34 passed (34) | 81.13% | 71.00% | 75.63% | 82.81% |

## Backend

```text
Coverage enabled with v8

 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > books tickets, stores the booking and decreases seats by the ticket count 71ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > keeps the price paid even if the event price changes later 20ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > allows booking every remaining seat, after which the event is sold out 18ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > rejects more tickets than seats available and leaves seats unchanged 14ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > rejects a zero ticket count with 400 and leaves seats unchanged 14ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > rejects a negative ticket count with 400 and leaves seats unchanged 13ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > rejects a fractional ticket count with 400 and leaves seats unchanged 15ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > rejects a a numeric string ticket count with 400 and leaves seats unchanged 13ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > rejects a null ticket count with 400 and leaves seats unchanged 12ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > rejects a missing ticket count with 400 and leaves seats unchanged 14ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > rejects booking an event that has already started 15ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > returns 404 for an unknown event 13ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > returns 400 for a malformed event id 16ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > requires authentication 13ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/book > never oversells under concurrent requests 92ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/add-seats > lets an admin add seats to an event 17ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/add-seats > re-opens a sold-out event for booking 17ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/add-seats > forbids non-admins 13ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/add-seats > rejects invalid body {"seats":0} with 400 14ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/add-seats > rejects invalid body {"seats":-5} with 400 11ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/add-seats > rejects invalid body {"seats":1.5} with 400 12ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/add-seats > rejects invalid body {"seats":"10"} with 400 12ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/add-seats > rejects invalid body {} with 400 14ms
 ✓ tests/integration/bookings.book.test.ts > POST /api/events/:id/add-seats > returns 404 for an unknown event 12ms
 ✓ tests/integration/bookings.manage.test.ts > GET /api/bookings/me > lists only the logged-in user's bookings, newest first, with event details 81ms
 ✓ tests/integration/bookings.manage.test.ts > GET /api/bookings/me > marks bookings for started events as not cancellable 18ms
 ✓ tests/integration/bookings.manage.test.ts > GET /api/bookings/me > returns an empty list for a user with no bookings 19ms
 ✓ tests/integration/bookings.manage.test.ts > GET /api/bookings/me > requires authentication 19ms
 ✓ tests/integration/bookings.manage.test.ts > POST /api/bookings/:id/cancel > cancels the booking and returns its tickets to the event 23ms
 ✓ tests/integration/bookings.manage.test.ts > POST /api/bookings/:id/cancel > cannot cancel the same booking twice 24ms
 ✓ tests/integration/bookings.manage.test.ts > POST /api/bookings/:id/cancel > forbids cancelling someone else's booking 20ms
 ✓ tests/integration/bookings.manage.test.ts > POST /api/bookings/:id/cancel > forbids even an admin from cancelling another user's booking 23ms
 ✓ tests/integration/bookings.manage.test.ts > POST /api/bookings/:id/cancel > refuses to cancel once the event has started 21ms
 ✓ tests/integration/bookings.manage.test.ts > POST /api/bookings/:id/cancel > returns 404 for an unknown booking 17ms
 ✓ tests/integration/bookings.manage.test.ts > POST /api/bookings/:id/cancel > returns 400 for a malformed booking id 13ms
 ✓ tests/integration/bookings.manage.test.ts > POST /api/bookings/:id/cancel > requires authentication 12ms
 ✓ tests/integration/bookings.manage.test.ts > POST /api/bookings/:id/cancel > handles simultaneous cancel requests without returning seats twice 32ms
 ✓ tests/integration/events.crud.test.ts > POST /api/events > lets an admin create an event and returns it with an id 70ms
 ✓ tests/integration/events.crud.test.ts > POST /api/events > requires authentication (401) 14ms
 ✓ tests/integration/events.crud.test.ts > POST /api/events > rejects an invalid token (401) 13ms
 ✓ tests/integration/events.crud.test.ts > POST /api/events > forbids non-admin users (403) 11ms
 ✓ tests/integration/events.crud.test.ts > POST /api/events > rejects a duplicate event code with a clear 409 error 15ms
 ✓ tests/integration/events.crud.test.ts > POST /api/events > rejects unknown category with 400 13ms
 ✓ tests/integration/events.crud.test.ts > POST /api/events > rejects negative price with 400 11ms
 ✓ tests/integration/events.crud.test.ts > POST /api/events > rejects fractional seats with 400 11ms
 ✓ tests/integration/events.crud.test.ts > POST /api/events > rejects negative seats with 400 16ms
 ✓ tests/integration/events.crud.test.ts > POST /api/events > rejects date in the past with 400 14ms
 ✓ tests/integration/events.crud.test.ts > POST /api/events > rejects invalid date with 400 10ms
 ✓ tests/integration/events.crud.test.ts > POST /api/events > rejects empty name with 400 11ms
 ✓ tests/integration/events.crud.test.ts > POST /api/events > rejects missing code with 400 11ms
 ✓ tests/integration/events.crud.test.ts > GET /api/events/:id > returns a single event to any logged-in user 12ms
 ✓ tests/integration/events.crud.test.ts > GET /api/events/:id > returns 404 for an unknown event 13ms
 ✓ tests/integration/events.crud.test.ts > GET /api/events/:id > returns 400 for a malformed id 13ms
 ✓ tests/integration/events.crud.test.ts > PUT /api/events/:id > lets an admin update event details 19ms
 ✓ tests/integration/events.crud.test.ts > PUT /api/events/:id > allows an event to keep its own code 18ms
 ✓ tests/integration/events.crud.test.ts > PUT /api/events/:id > rejects changing the code to another event's code 13ms
 ✓ tests/integration/events.crud.test.ts > PUT /api/events/:id > forbids non-admins 12ms
 ✓ tests/integration/events.crud.test.ts > PUT /api/events/:id > returns 404 for an unknown event 12ms
 ✓ tests/integration/events.crud.test.ts > PUT /api/events/:id > rejects an empty update body 12ms
 ✓ tests/integration/events.crud.test.ts > DELETE /api/events/:id > lets an admin delete an event 13ms
 ✓ tests/integration/events.crud.test.ts > DELETE /api/events/:id > forbids non-admins 11ms
 ✓ tests/integration/events.crud.test.ts > DELETE /api/events/:id > returns 404 for an unknown event 11ms
 ✓ tests/integration/auth.test.ts > POST /api/auth/register > creates a user and returns a token without exposing the password 70ms
 ✓ tests/integration/auth.test.ts > POST /api/auth/register > stores a hashed password, never the plain text 15ms
 ✓ tests/integration/auth.test.ts > POST /api/auth/register > normalises the email to lower case 14ms
 ✓ tests/integration/auth.test.ts > POST /api/auth/register > rejects a duplicate email with 409 15ms
 ✓ tests/integration/auth.test.ts > POST /api/auth/register > rejects missing name with a validation error 9ms
 ✓ tests/integration/auth.test.ts > POST /api/auth/register > rejects invalid email with a validation error 8ms
 ✓ tests/integration/auth.test.ts > POST /api/auth/register > rejects short password with a validation error 7ms
 ✓ tests/integration/auth.test.ts > POST /api/auth/register > ignores any attempt to self-assign the ADMIN role 12ms
 ✓ tests/integration/auth.test.ts > POST /api/auth/login > returns a token for valid credentials 15ms
 ✓ tests/integration/auth.test.ts > POST /api/auth/login > rejects a wrong password with 401 14ms
 ✓ tests/integration/auth.test.ts > POST /api/auth/login > rejects an unknown email with the same 401 (no user enumeration) 13ms
 ✓ tests/integration/auth.test.ts > POST /api/auth/login > rejects a malformed body with 400 12ms
 ✓ tests/integration/events.search.test.ts > GET /api/events > lists only upcoming events, soonest first 60ms
 ✓ tests/integration/events.search.test.ts > GET /api/events > requires authentication 14ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > matches part of the name, ignoring case 15ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > matches part of the venue 12ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > filters by category (case-insensitive) 13ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > filters by date range 13ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > can find past events when an earlier "from" date is given 12ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > filters by price range (inclusive) 31ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > combines several filters 17ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > treats LIKE wildcards in the search text literally 11ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > with no filters returns all upcoming events 11ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > rejects min price above max price with 400 15ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > rejects from after to with 400 16ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > rejects an invalid date with 400 14ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > rejects an unknown category with 400 13ms
 ✓ tests/integration/events.search.test.ts > GET /api/events/search > rejects a negative price with 400 14ms
 ✓ tests/integration/infrastructure.test.ts > error handling > answers malformed JSON with a 400 INVALID_JSON error 31ms
 ✓ tests/integration/infrastructure.test.ts > error handling > hides unexpected errors behind a generic 500 response 5ms
 ✓ tests/integration/infrastructure.test.ts > migrations > are idempotent: running them again applies nothing new 9ms
 ✓ tests/integration/health.test.ts > GET /api/health > reports that the API is up 26ms
 ✓ tests/integration/health.test.ts > GET /api/health > returns a JSON 404 for unknown routes 4ms
 ✓ tests/unit/event.service.test.ts > EventService (unit) > lists upcoming events using the injected clock as the lower bound 3ms
 ✓ tests/unit/event.service.test.ts > EventService (unit) > defaults search to upcoming events when no "from" is given 1ms
 ✓ tests/unit/event.service.test.ts > EventService (unit) > respects an explicit "from" date in search 0ms
 ✓ tests/unit/booking.service.test.ts > BookingService.book (unit) > charges ticket price x tickets and reserves the seats 3ms
 ✓ tests/unit/booking.service.test.ts > BookingService.book (unit) > rounds the total to whole paise to avoid floating point drift 0ms
 ✓ tests/unit/booking.service.test.ts > BookingService.book (unit) > refuses an event starting exactly now 1ms
 ✓ tests/unit/booking.service.test.ts > BookingService.book (unit) > refuses when tickets exceed seats and changes nothing 0ms
 ✓ tests/unit/booking.service.test.ts > BookingService.book (unit) > reports a missing event as NOT_FOUND 0ms
 ✓ tests/unit/auth.service.test.ts > AuthService (unit) > maps a concurrent duplicate-email insert to EMAIL_TAKEN instead of a 500 4ms
 ✓ tests/unit/auth.service.test.ts > AuthService (unit) > re-throws unexpected repository errors 1ms

 Test Files  10 passed (10)
      Tests  105 passed (105)
   Start at  19:12:35
   Duration  4.33s (tests 57%, import 36%, worker 4%, transform 3%)

    Isolate  10 workers spawned · ~80ms startup each (spawn + environment, per file)
             at least ~723ms faster with isolate: false — reuses workers across files instead of one per file

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   95.79 |    84.47 |   98.09 |    96.5 |                   
 src/config        |     100 |       45 |     100 |     100 |                   
  env.ts           |     100 |       45 |     100 |     100 | 7-19              
 src/db            |   74.19 |    71.42 |   71.42 |   70.37 |                   
  migrate.ts       |   57.89 |    71.42 |      60 |      50 | 24-27,33-37       
 src/lib           |   94.73 |    71.42 |     100 |     100 |                   
  password.ts      |     100 |       50 |     100 |     100 | 10                
  token.ts         |    87.5 |       80 |     100 |     100 | 25                
 src/middleware    |     100 |    95.23 |     100 |     100 |                   
  validate.ts      |     100 |    85.71 |     100 |     100 | 14                
 src/modules/auth  |     100 |    93.75 |     100 |     100 |                   
  ...repository.ts |     100 |       80 |     100 |     100 | 45                
 ...dules/bookings |   98.21 |    96.29 |     100 |     100 |                   
  ...ng.service.ts |   97.05 |    95.45 |     100 |     100 | 75                
 ...modules/events |   96.61 |    88.13 |     100 |   97.93 |                   
  ...repository.ts |     100 |    87.09 |     100 |     100 | 96,101-118        
  event.service.ts |   89.18 |    85.71 |     100 |   92.85 | 72-73             
-------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 95.79% ( 319/333 )
Branches     : 84.47% ( 136/161 )
Functions    : 98.09% ( 103/105 )
Lines        : 96.5% ( 276/286 )
================================================================================
```

## Frontend

```text
Coverage enabled with v8

 ✓ src/__tests__/pages.test.tsx > EventsPage > lists upcoming events as tickets 116ms
 ✓ src/__tests__/pages.test.tsx > EventsPage > searches with the chosen filters 149ms
 ✓ src/__tests__/pages.test.tsx > EventsPage > books tickets and confirms success 81ms
 ✓ src/__tests__/pages.test.tsx > MyBookingsPage > shows Cancel only on bookings that can still be cancelled 18ms
 ✓ src/__tests__/pages.test.tsx > MyBookingsPage > cancels a booking after confirmation 27ms
 ✓ src/__tests__/pages.test.tsx > MyBookingsPage > invites users with no bookings to browse events 11ms
 ✓ src/__tests__/pages.test.tsx > AdminEventsPage > creates an event from the form 211ms
 ✓ src/__tests__/pages.test.tsx > AdminEventsPage > deletes an event after confirmation 18ms
 ✓ src/__tests__/pages.test.tsx > AdminEventsPage > adds seats to an event 42ms
 ✓ src/__tests__/pages.test.tsx > AdminEventsPage > shows API errors such as a duplicate code inside the form 42ms
 ✓ src/__tests__/auth.test.tsx > LoginPage > logs in, stores the session and goes to the events page 221ms
 ✓ src/__tests__/auth.test.tsx > LoginPage > shows the server message when credentials are wrong 113ms
 ✓ src/__tests__/auth.test.tsx > RegisterPage > creates an account and signs the user in 159ms
 ✓ src/__tests__/auth.test.tsx > RegisterPage > checks password length before calling the API 137ms
 ✓ src/__tests__/auth.test.tsx > route guards > sends visitors who are not logged in to the login page 3ms
 ✓ src/__tests__/auth.test.tsx > route guards > shows protected pages to logged-in users 2ms
 ✓ src/__tests__/auth.test.tsx > route guards > keeps regular users out of admin pages 3ms
 ✓ src/__tests__/auth.test.tsx > route guards > lets admins into admin pages 2ms
 ✓ src/__tests__/BookDialog.test.tsx > <BookDialog /> > starts at one ticket and shows the total 61ms
 ✓ src/__tests__/BookDialog.test.tsx > <BookDialog /> > updates the total as tickets increase 65ms
 ✓ src/__tests__/BookDialog.test.tsx > <BookDialog /> > cannot go above the seats available or below one 19ms
 ✓ src/__tests__/BookDialog.test.tsx > <BookDialog /> > blocks typed values outside the allowed range 32ms
 ✓ src/__tests__/BookDialog.test.tsx > <BookDialog /> > confirms with the chosen ticket count 37ms
 ✓ src/__tests__/BookDialog.test.tsx > <BookDialog /> > shows the server error when booking fails 22ms
 ✓ src/__tests__/EventTicket.test.tsx > <EventTicket /> > shows the event details 107ms
 ✓ src/__tests__/EventTicket.test.tsx > <EventTicket /> > calls onBook with the event when "Book" is pressed 43ms
 ✓ src/__tests__/EventTicket.test.tsx > <EventTicket /> > disables "Book" when the event is sold out 9ms
 ✓ src/__tests__/EventTicket.test.tsx > <EventTicket /> > disables "Book" when the event has already started 7ms
 ✓ src/__tests__/eventStatus.test.ts > bookingAvailability > is bookable when the event is upcoming and has seats 2ms
 ✓ src/__tests__/eventStatus.test.ts > bookingAvailability > is not bookable when sold out 0ms
 ✓ src/__tests__/eventStatus.test.ts > bookingAvailability > is not bookable once the event has started, even with seats left 0ms
 ✓ src/__tests__/eventStatus.test.ts > bookingAvailability > reports "Started" before "Sold out" for past sold-out events 0ms
 ✓ src/__tests__/eventStatus.test.ts > toSearchParams > drops empty filters and trims text 0ms
 ✓ src/__tests__/eventStatus.test.ts > toSearchParams > turns a date range into whole-day ISO bounds 0ms

 Test Files  5 passed (5)
      Tests  34 passed (34)
   Start at  19:12:40
   Duration  5.62s (environment 38%, tests 37%, setup 11%, transform 6%, import 5%, worker 4%)

    Isolate  5 workers spawned · ~450ms startup each (spawn + environment, per file)
             at least ~1.80s faster with isolate: false — reuses workers across files instead of one per file

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   81.13 |       71 |   75.63 |   82.81 |                   
 src               |       0 |        0 |       0 |       0 |                   
  App.tsx          |       0 |        0 |       0 |       0 | 13-14             
 src/api           |   46.42 |    30.55 |      25 |   48.93 |                   
  client.ts        |    38.7 |     8.69 |      50 |   46.15 | 19,30-53          
  endpoints.ts     |   54.16 |    69.23 |    8.33 |      50 | 22-39             
 src/components    |   90.29 |    84.78 |   89.74 |   92.22 |                   
  BookDialog.tsx   |    90.9 |    88.88 |   83.33 |      95 | 53                
  EventForm.tsx    |   95.45 |     90.9 |     100 |     100 | 37-51             
  Layout.tsx       |       0 |        0 |       0 |       0 | 5-14              
  Modal.tsx        |     100 |       50 |     100 |     100 | 15-23             
  ...ctedRoute.tsx |    90.9 |    83.33 |     100 |     100 | 16                
  ...chFilters.tsx |   84.61 |      100 |   85.71 |   83.33 | 41-42             
 src/context       |   79.16 |    83.33 |   85.71 |   80.95 |                   
  AuthContext.tsx  |   79.16 |    83.33 |   85.71 |   80.95 | 22,37-39          
 src/pages         |   87.96 |    73.68 |    82.6 |   89.16 |                   
  ...ventsPage.tsx |   82.97 |    68.57 |   78.94 |   83.33 | ...66,120-127,146 
  EventsPage.tsx   |   89.47 |     87.5 |   77.77 |   88.23 | 42,71             
  LoginPage.tsx    |     100 |    83.33 |     100 |     100 | 25                
  ...kingsPage.tsx |      92 |       75 |   77.77 |    90.9 | 32,46             
  RegisterPage.tsx |   83.33 |       60 |     100 |   90.47 | 29-30             
-------------------|---------|----------|---------|---------|-------------------

=============================== Coverage summary ===============================
Statements   : 81.13% ( 271/334 )
Branches     : 71% ( 169/238 )
Functions    : 75.63% ( 90/119 )
Lines        : 82.81% ( 241/291 )
================================================================================
```
