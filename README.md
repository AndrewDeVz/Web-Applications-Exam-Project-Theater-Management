# Web Applications – Exam #1: Theater Reservation

## Student: s349609 DE VITO ANDREA

## React Client Application Routes

- Route `/`: public theater map, shows seats colored by their status. Logged-in users also get a "New reservation" shortcut.
- Route `/login`: login form (email + password). For admin users it then shows the TOTP form for the optional 2FA step.
- Route `/reservations`: list of the reservations owned by the logged-in user, with actions to create, edit or delete them.
- Route `/reservations/all`: admin-only (after 2FA) list of all the reservations of every user, with actions to edit or delete any of them.
- Route `/reservations/new`: form to create a new reservation, either by manual seat selection on the map or by automatic assignment (number + category).
- Route `/reservations/:reservationId/edit`: form to edit an existing reservation by adding/removing seats on the map. `:reservationId` is the id of the reservation to edit.
- Route `/*`: catch-all page for non-existing routes (not found).

## API Server

### Seats

GET `/api/seats` (public)
  - request: no parameters, no body.
  - response: array of `{id, row, seatNumber, category, status}`, where `status` is `free` or `reserved`.
  - codes: 200 on success, 500 on database error.

### Reservations

GET `/api/reservations` (authenticated)
  - request: no parameters, no body (the owner is taken from the session).
  - response: array of the user's reservations `{id, userId, seats: [ {id, row, seatNumber, category} ] }`.
  - codes: 200 on success, 401 if not authenticated, 500 on database error.

GET `/api/reservations/all` (admin + 2FA)
  - request: no parameters, no body.
  - response: array of every reservation `{id, userId, userName, userEmail, seats: [...]}`.
  - codes: 200 on success, 401 if not authenticated or not an admin with 2FA, 500 on database error.

POST `/api/reservations` (authenticated)
  - request: body `{seatIds: [int]}` (manual selection) or `{count: int, category: 'normal'|'premium'}` (automatic assignment).
  - response: `{id}` of the new reservation. On failure `{error}` plus `conflictSeats` or `waitingSeats` when applicable.
  - codes: 201 on success, 401 if not authenticated, 409 if some seats are already reserved or within the 40s waiting time, 422 on invalid input or non-existing/not-enough seats, 500 on database error.

PUT `/api/reservations/:id` (owner or admin + 2FA)
  - request: `:id` is the reservation id, body `{seatIds: [int]}` (the new full seat set).
  - response: empty on success. On failure `{error}` plus `conflictSeats` or `waitingSeats` when applicable.
  - codes: 200 on success, 401 if not authenticated, 403 if not the owner nor an admin with 2FA, 404 if the reservation does not exist, 409 on seat conflict or 40s waiting time, 422 on invalid input, 500 on database error.

DELETE `/api/reservations/:id` (owner or admin + 2FA)
  - request: `:id` is the reservation id, no body.
  - response: empty on success, `{error}` on failure.
  - codes: 200 on success, 401 if not authenticated, 403 if not the owner nor an admin with 2FA, 404 if the reservation does not exist, 422 on invalid input, 500 on database error.

### Sessions / Authentication

POST `/api/sessions` (public)
  - request: body `{username, password}`.
  - response: `{id, email, name, isAdmin, canDoTotp, isTotp}` on success.
  - codes: 200 on success, 401 on wrong username or password.

GET `/api/sessions/current` (public)
  - request: no parameters, no body (reads the current session).
  - response: the current user `{id, email, name, isAdmin, canDoTotp, isTotp}`.
  - codes: 200 if a session is active, 401 if not authenticated.

DELETE `/api/sessions/current` (public)
  - request: no parameters, no body (logout of the current session).
  - response: empty.
  - codes: 200 on success.

POST `/api/login-totp` (authenticated)
  - request: body `{code}` (the 6-digit TOTP code for the admin 2FA step).
  - response: `{otp: 'authorized'}` on success.
  - codes: 200 on success, 400 if the user has no TOTP secret, 401 on wrong/invalid code, 500 on database error.

## Database Tables

- Table `users`: registered users and their credentials. Columns: `id` (PK), `email` (unique), `name`, `salt`, `hash`, `secret` (TOTP secret, null if 2FA not available), `lastTotpStep` (last used TOTP step, anti-replay), `isAdmin`.
- Table `seats`: all the physical seats of the theater. Columns: `id` (PK), `row` (letter), `seatNumber`, `category` (`normal`/`premium`).
- Table `reservations`: a reservation made by a user. Columns: `id` (PK), `userId` (FK to users).
- Table `reservation_seats`: seats belonging to each reservation (many-to-many). Columns: `reservationId` (FK), `seatId` (FK). PK is the pair (`reservationId`, `seatId`).
- Table `seat_release_log`: tracks when a user released a seat, to enforce the 40s re-booking rule. Columns: `seatId` (FK), `userId` (FK), `releasedAt` (timestamp). PK is the pair (`seatId`, `userId`).

## Main React Components

- `App`: top-level component, holds the global state (seats, reservations, auth) and defines routes and the create/update/delete/auth operations.
- `NavigationBar`: top bar with navigation links, the authentication status and the login/logout button.
- `TheaterMap`: renders the seat grid grouped by row, colors each seat by status, and shows a context-aware legend (public / create / edit).
- `ReservationForm`: form to create a reservation, manual (map selection) or automatic (count + category).
- `EditReservation`: edits an existing reservation by toggling seats on the map (adds free seats, removes owned ones).
- `ReservationList`: table of reservations with edit/delete actions. In admin view it also shows the owner.
- `AuthComponents` (`LoginForm`, `TotpForm`): the login form and the TOTP 2FA form.
- `Layout` (various `*Layout`): wrappers that connect each route to the proper component and pass down the needed props.

## Screenshots

![Seat selection map](./img/publicMapScreenshot.png)
![New reservation - Manual selection (user view)](./img/newReservationManualSelectionScreenshotUser.png)
![New reservation - Automatic selection (user view)](./img/newReservationAutomaticSelectionScreenshotUser.png)
![My Reservation (user view)](./img/myReservationsScreenshotUser.png)
![All Reservations (admin view)](./img/allReservationsScreenshotAdmin.png)


## Users Credentials

All users share the same password to simplify testing: **`pwd`**

| Email | Password | Name | Role |
|---|---|---|---|
| u1@p.it | pwd | User 1 | admin (can do 2FA) |
| u2@p.it | pwd | User 2 | admin (can do 2FA) |
| u3@p.it | pwd | User 3 | user |
| u4@p.it | pwd | User 4 | user |

For the admin 2FA step, the TOTP secret is configured in the database.
Use authenticator app initialized with that secret to generate the 6-digit code.
