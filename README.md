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

* **GET `/api/seats`**: Get all the seats with their status (public).
  - **Response body**: JSON array of seats, each with its status (`free` or `reserved`):
    ```
    [ { "id": 1, "row": "A", "seatNumber": 1, "category": "premium", "status": "reserved" },
      { "id": 17, "row": "C", "seatNumber": 1, "category": "normal", "status": "free" }, ... ]
    ```
  - Codes: `200 OK`, `500 Internal Server Error`.


* **GET `/api/reservations`**: Get the reservations owned by the logged-in user (the owner comes from the session).
  - **Response body**: JSON array of the user's reservations, each with its seats:
    ```
    [ { "id": 1, "userId": 1,
        "seats": [ { "id": 1, "row": "A", "seatNumber": 1, "category": "premium" },
                   { "id": 2, "row": "A", "seatNumber": 2, "category": "premium" } ] }, ... ]
    ```
  - Codes: `200 OK`, `401 Unauthorized`, `500 Internal Server Error`.


* **GET `/api/reservations/all`**: Get every reservation in the system, with owner name and email (admin + 2FA only).
  - **Response body**: JSON array of all reservations, each including the owner info:
    ```
    [ { "id": 3, "userId": 3, "userName": "User 3", "userEmail": "u3@p.it",
        "seats": [ { "id": 50, "row": "F", "seatNumber": 2, "category": "normal" } ] }, ... ]
    ```
  - Codes: `200 OK`, `401 Unauthorized` (not authenticated or not an admin with 2FA), `500 Internal Server Error`.


* **POST `/api/reservations`**: Create a new reservation for the logged-in user, either manual or automatic.
  - **Request**: JSON object with either _seatIds_ (manual selection) or _count_ and _category_ (automatic assignment):
    ```
    { "seatIds": [ 33, 34, 35 ] }
    ```
    ```
    { "count": 3, "category": "normal" }
    ```
  - **Response body**: JSON object with the new reservation _id_ on success, or an error description (with the conflicting/waiting seats when applicable):
    ```
    { "id": 9 }
    ```
    ```
    { "error": "Some seats are already reserved by another user", "conflictSeats": [ "A1", "A2" ] }
    ```
  - Codes: `201 Created`, `401 Unauthorized`, `409 Conflict` (some seats are already reserved or within the 40s waiting time), `422 Unprocessable Entity` (invalid input, or non-existing/not-enough seats), `500 Internal Server Error`.


* **PUT `/api/reservations/:id`**: Replace the whole seat set of an existing reservation (owner or admin + 2FA). `:id` is the reservation id.
  - **Request**: JSON object with the new full _seatIds_ set:
    ```
    { "seatIds": [ 25, 26, 27 ] }
    ```
  - **Response body**: Empty on success, or an error description (with the conflicting/waiting seats when applicable):
    ```
    { "error": "Too early to re-reserve some seats (40s waiting time)", "waitingSeats": [ "F4", "F5" ] }
    ```
  - Codes: `200 OK`, `401 Unauthorized`, `403 Forbidden` (not the owner nor an admin with 2FA), `404 Not Found` (the reservation does not exist), `409 Conflict` (seat conflict or 40s waiting time), `422 Unprocessable Entity` (invalid input), `500 Internal Server Error`.


* **DELETE `/api/reservations/:id`**: Delete a whole reservation (owner or admin + 2FA). `:id` is the reservation id. The released seats start their 40s waiting time.
  - **Response body**: Empty on success, otherwise a JSON object with the error.
  - Codes: `200 OK`, `401 Unauthorized`, `403 Forbidden` (not the owner nor an admin with 2FA), `404 Not Found` (the reservation does not exist), `422 Unprocessable Entity` (invalid input), `500 Internal Server Error`.


### Authentication APIs

* **POST `/api/sessions`**: Authenticate and login the user.
  - **Request**: JSON object with _username_ (equal to the email) and _password_:
    ```
    { "username": "u1@p.it", "password": "pwd" }
    ```
  - **Response body**: JSON object with the public user info on success, or an error description:
    ```
    { "id": 1, "email": "u1@p.it", "name": "User 1",
      "isAdmin": 1, "canDoTotp": true, "isTotp": false }
    ```
  - Codes: `200 OK`, `401 Unauthorized` (wrong username or password).


* **GET `/api/sessions/current`**: Get info on the logged-in user (reads the current session).
  - **Response body**: JSON object with the same public user info as in login:
    ```
    { "id": 1, "email": "u1@p.it", "name": "User 1",
      "isAdmin": 1, "canDoTotp": true, "isTotp": false }
    ```
  - Codes: `200 OK`, `401 Unauthorized` (not authenticated).


* **DELETE `/api/sessions/current`**: Logout the current user.
  - **Response body**: Empty.
  - Codes: `200 OK`.


* **POST `/api/login-totp`**: Perform the admin 2FA through TOTP.
  - **Request**: JSON object with the 6-digit _code_:
    ```
    { "code": "123456" }
    ```
  - **Response body**: Fixed JSON object in case of success:
    ```
    { "otp": "authorized" }
    ```
  - Codes: `200 OK`, `400 Bad Request` (the user has no TOTP secret), `401 Unauthorized` (wrong/invalid code), `500 Internal Server Error`.
  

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
