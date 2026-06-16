'use strict';

import express from 'express';
import morgan from 'morgan';
import { check, validationResult } from 'express-validator'; // validation middleware
import cors from 'cors';

import passport from 'passport';               // auth middleware
import LocalStrategy from 'passport-local';    // username and password for login
import session from 'express-session';         // enable sessions

import { TOTP } from 'otpauth';                // TOTP for 2FA

import dao from './dao-seats-reservations.mjs';                   
import userDao from './dao-users.mjs';         

//init express
const app = express();
const port = 3001;

//set-up middlewares
const corsOptions = {
  origin: 'http://localhost:5173',
  credentials: true,
};
app.use(cors(corsOptions));
app.use(morgan('dev'));
app.use(express.json()); //to automatically decode incoming json

//setup passport

//set up the "username and password" login strategy, verifying them
//NOTE: the "username" form field actually carries the user email
passport.use(new LocalStrategy(
  function (username, password, done) {
    userDao.getUser(username, password).then((user) => {
      if (!user)
        return done(null, false, { message: 'Wrong username or password' });

      return done(null, user);
    });
  }
));

//serialize and de-serialize the user (user object <-> session)
//serialize only the user id and store it in the session
passport.serializeUser((user, done) => {
  done(null, user.id);
});

//starting from the id in the session, we extract the current (logged-in) user
passport.deserializeUser((id, done) => {
  userDao.getUserById(id)
    .then(user => {
      done(null, user); //this will be available in req.user
    }).catch(err => {
      done(err, null);
    });
});

//verify a TOTP token for a user, with anti-replay protection
//returns true if the code is valid AND not already used (step > lastTotpStep)
//on success it updates user.lastTotpStep (the caller persists it in the DB)
function verifyTotpToken(user, token) {
  const totp = new TOTP({
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
    secret: user.secret
  });

  //validate the code: delta is how many steps away the token is, or null if invalid
  const delta = totp.validate({ token, window: 1 });
  if (delta === null) {
    return false; //invalid code
  }

  //counter() gives the current step index, so the used step is counter + delta
  const currentCounter = totp.counter();
  const actualStep = currentCounter + delta;

  //anti-replay: reject a step already used (replay or older step)
  if (actualStep <= user.lastTotpStep)
    return false;

  //accept: remember the last used step (persisted by the caller)
  user.lastTotpStep = actualStep;
  return true;
}

//custom middleware: check if a given request is coming from an authenticated user
const isLoggedIn = (req, res, next) => {
  if (req.isAuthenticated())
    return next();

  return res.status(401).json({error: 'Not authenticated'});
};

//custom middleware: check if the user is an admin AND completed the TOTP step
function isAdminTotp(req, res, next) {
  if (req.user.isAdmin && req.session.method === 'totp')
    return next();

  return res.status(401).json({error: 'Not authorized (admin + 2FA required)' });
}

//setup the session
app.use(session({
  secret: 'wge8d239bwd93rkskb',   //secret used by express-session to sign session cookie
  resave: false,
  saveUninitialized: false
}));

//init passport
app.use(passport.initialize());
app.use(passport.session());





//build the user object to send to the client 
//WITHOUT PRIVATE INFO --> no secret, no hash/salt
function clientUserInfo(req) {
  const user = req.user;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    isAdmin: user.isAdmin,
    canDoTotp: user.secret ? true : false,
    isTotp: req.session.method === 'totp'
  };
}


//automatic assignment mechanism (used when users specify number of seats and category):
//if a single row has at least "count" free seats for that category, take them from that row
//otherwise any "count" free seats for that category are acceptable, even if they are not in the same row
//freeSeatsForCategory are already filtered by category and ordered by row+number in SQL query
//returns an array of seats of length "count", or null if there are not enough
function pickSeatsAutomatically(freeSeatsForCategory, count) {

  //not enough seats of this category at all
  if (freeSeatsForCategory.length < count) {
    return null;
  }

  //group the free seats by row
  //obtain an object like:
  //  { 
  //      A: [ {row: "A", seatNumber: 1}, {row: "A", seatNumber: 2} ]
  //      ...
  //  }
  const byRow = {};
  freeSeatsForCategory.forEach(seat => {
    if (!byRow[seat.row]) {
      byRow[seat.row] = [];
    }
    byRow[seat.row].push(seat);
  });

  //try to find a single row that can hold all the requested seats
  for (const row of Object.keys(byRow)) {
    if (byRow[row].length >= count) {
      return byRow[row].slice(0, count); //take first count elements of the row_array
    }
  }

  //no single row fits --> take the first "count" free seats (any position)
  return freeSeatsForCategory.slice(0, count);
}


//validate a requested set of seats before booking (used by create and update)
async function validateSeatSet(userId, seatIds, reservationId = null) {

  //check seats existence
  const foundSeats = await dao.getSeatsByIds(seatIds);
  if (foundSeats.length !== seatIds.length) {
    return { ok: false, status: 422, body: { error: 'One or more requested seats do not exist' } };
  }

  //check seats availability (available or taken by another user --> conflict)
  let reservedIds = await dao.getReservedSeatIds();
  //update case --> reservationID not null
  if (reservationId !== null) {
    const ownSeatIds = await dao.getSeatIdsByReservation(reservationId);
    //seats in this reservation are already of the user, so removing them from potential conflicts
    reservedIds = reservedIds.filter(id => !ownSeatIds.includes(id));
  }
  const conflictSeats = foundSeats.filter(s => reservedIds.includes(s.id));
  if (conflictSeats.length > 0) {
    return {
      ok: false,
      status: 409,
      body: {
        error: 'Some seats are already reserved by another user',
        conflictSeats: conflictSeats.map(s => `${s.row}${s.seatNumber}`)
      }
    };
  }

  //check waiting time --> the user cannot re-book seats released less than 40s ago
  const blockedIds = await dao.checkWaitingTime(userId, seatIds);
  if (blockedIds.length > 0) {
    const blockedSeats = foundSeats.filter(s => blockedIds.includes(s.id));
    return {
      ok: false,
      status: 409,
      body: {
        error: 'Too early to re-reserve some seats (40s waiting time)',
        waitingSeats: blockedSeats.map(s => `${s.row}${s.seatNumber}`)
      }
    };
  }

  //no problems about existence, availability and waiting time --> seats validated
  return { ok: true, seats: foundSeats };
}





//SEATS API

//GET /api/seats
//can be used by everyone
//returns all seats with their status (free/reserved)
app.get('/api/seats', (req, res) => {
  dao.getAllSeats()
    .then(seats => res.json(seats))
    .catch((err) => { 
      //console.log(err); //debugging
      res.status(500).json({ error: 'Database error while retrieving seats' }); 
    });
});




//RESERVATION API

//GET /api/reservations
//can be used by authenticated users
//returns the reservations owned by the logged-in user
//IMPORTANT NOTE: the owner comes from req.user.id (the session), never from the client
app.get('/api/reservations', isLoggedIn, (req, res) => {
  dao.getReservationsByUser(req.user.id)
    .then(reservations => res.json(reservations))
    .catch((err) => { 
      //console.log(err); //debugging 
      res.status(500).json({ error: 'Database error while retrieving reservations' }); 
    });
});

//GET /api/reservations/all
//can be used only by an admin who completed the TOTP step
//returns every reservation in the system, with the owner email and name (avoid homonyms)
app.get('/api/reservations/all', isLoggedIn, isAdminTotp, (req, res) => {
  dao.getAllReservations()
    .then(reservations => res.json(reservations))
    .catch((err) => { 
      //console.log(err); //debugging 
      res.status(500).json({ error: 'Database error while retrieving all reservations' }); 
    });
});

//POST /api/reservations
//can be used by any authenticated user
//creates a new reservation owned by the logged-in user
//two request are possible: manual { seatIds: [..] } or automatic { count, category }
app.post('/api/reservations', isLoggedIn, [
  check('seatIds').optional().isArray({ min: 1 }),
  check('seatIds.*').optional().isInt({ min: 1 }),
  check('count').optional().isInt({ min: 1 }),
  check('category').optional().isIn(['normal', 'premium'])
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }

  const userId = req.user.id;
  const { seatIds, count, category } = req.body;

  try {
    let seatsToBook;

    if (seatIds && seatIds.length > 0) {
      //manual selection
      const validation = await validateSeatSet(userId, seatIds);
      if (!validation.ok)
        return res.status(validation.status).json(validation.body);
      seatsToBook = seatIds;

    } else if (count && category) {
      //automatic assignment
      const freeSeats = await dao.getFreeSeatsByCategory(category); //doesn't check waiting time here
      const picked = pickSeatsAutomatically(freeSeats, count);
      if (!picked)
        return res.status(422).json({ error: `Not enough ${category} seats available` });

      //have to validate seats for the check on 40s waiting time
      //scenario for which this check is needed:
      /* userX releases seat A1
         then asks for an automatic assignment choosing 1 premium seat
         without this validation check, A1 could be reassigned to userX
         before 40s waiting time 
      */
      const pickedIds = picked.map(s => s.id);
      const validation = await validateSeatSet(userId, pickedIds);
      if (!validation.ok)
        return res.status(validation.status).json(validation.body);
      seatsToBook = pickedIds;

    } else {
      //neither manual nor automatic request is valid
      return res.status(422).json({ error: 'Provide either seatIds, or count and category' });
    }

    const newId = await dao.createReservation(userId, seatsToBook);
    res.status(201).json({ id: newId });

  } catch (err) {
    //console.log(err); //debugging
    res.status(500).json({ error: 'Database error during reservation creation' });
  }
});

//PUT /api/reservations/<id>
//can be used by the owner of the reservation or by an admin who completed the TOTP step
//replaces the whole seat set of an existing reservation
app.put('/api/reservations/:id', isLoggedIn, [
  check('id').isInt({ min: 1 }),
  check('seatIds').isArray({ min: 1 }),
  check('seatIds.*').isInt({ min: 1 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }

  const reservationId = Number(req.params.id); //Number() because req.params.id is taken as a string
  const newSeatIds = req.body.seatIds;

  try {
    //load the reservation to check existence and ownership
    const reservation = await dao.getReservationById(reservationId);
    if (!reservation)
      return res.status(404).json({ error: 'Reservation not found' });

    //authorization check
    const isOwner = reservation.userId === req.user.id;
    const isAdmin = req.user.isAdmin && req.session.method === 'totp';
    if (!isOwner && !isAdmin)
      return res.status(403).json({ error: 'Not authorized to modify this reservation' });

    //validate the new seat set (ignoring the seats already in this reservation)
    const ownerId = reservation.userId;
    const validation = await validateSeatSet(ownerId, newSeatIds, reservationId);
    if (!validation.ok)
      return res.status(validation.status).json(validation.body);

    const oldSeatIds = reservation.seats.map(s => s.id);
    await dao.updateReservation(reservationId, ownerId, newSeatIds, oldSeatIds);
    res.status(200).end(); //just sending ok, so .end()

  } catch (err) {
    //console.log(err); //debugging
    res.status(500).json({ error: 'Database error during reservation update' });
  }
});

//DELETE /api/reservations/<id>
//can be used by the owner of the reservation or by an admin who completed the TOTP step
//deletes a whole reservation
//the released seats start their 40s waiting time
app.delete('/api/reservations/:id', isLoggedIn, [
  check('id').isInt({ min: 1 })
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() });
  }

  const reservationId = Number(req.params.id); //Number() because req.params.id is taken as a string

  try {
    const reservation = await dao.getReservationById(reservationId);
    if (!reservation)
      return res.status(404).json({ error: 'Reservation not found' });

    const isOwner = reservation.userId === req.user.id;
    const isAdmin = req.user.isAdmin && req.session.method === 'totp';
    if (!isOwner && !isAdmin)
      return res.status(403).json({ error: 'Not authorized to delete this reservation' });

    await dao.deleteReservation(reservationId, reservation.userId);
    res.status(200).end(); //just sending ok, so .end()

  } catch (err) {
    //console.log(err); //debugging
    res.status(500).json({ error: 'Database error during reservation deletion' });
  }
});





//USER API

//POST /api/sessions
//can be used by everyone
//performs the login with username (email) and password
//on success returns the PUBLIC user info (so no secret, hash and salt)
app.post('/api/sessions', function (req, res, next) {
  passport.authenticate('local', (err, user, info) => {
    if (err)
      return next(err);
    if (!user) {
      //display wrong login message
      return res.status(401).json({ error: info.message });
    }
    //success, perform the login
    req.login(user, (err) => {
      if (err)
        return next(err);

      //req.user contains the authenticated user, we send the public info back
      return res.json(clientUserInfo(req));
    });
  })(req, res, next);
});


//POST /api/login-totp
//can be used by an authenticated user who has a TOTP secret, otherwise error
//verifies the 6-digit TOTP code and, if success, marks the session as 'totp'
//anti-replay: a code from an already used step is rejected
app.post('/api/login-totp', isLoggedIn, async (req, res) => {
  
  //only users that actually have a secret can do TOTP
  if (!req.user.secret) {
    return res.status(400).json({ error: 'Cannot authenticate with TOTP' });
  }

  const success = verifyTotpToken(req.user, req.body.code);
  if (success) {
    //mark this session as 2FA-verified
    req.session.method = 'totp';
    //store the last used step in the DB for replay protection
    try {
      await userDao.updateLastTotpStep(req.user.id, req.user.lastTotpStep);
    } catch (err) {
      //console.log(err); //debugging
      return res.status(500).json({ error: 'Database error' });
    }
    return res.json({ otp: 'authorized' });
  } else {
    return res.status(401).json({ error: 'Cannot authenticate with TOTP' });
  }
});

//GET /api/sessions/current
//can be used by everyone
//returns the current user info if a session is active, 401 otherwise
app.get('/api/sessions/current', (req, res) => {
  if (req.isAuthenticated())
    res.status(200).json(clientUserInfo(req));
  else
    res.status(401).json({ error: 'Not authenticated' });
});

//DELETE /api/sessions/current
//can be used by everyone (logout has no effect if not logged in)
//destroys the current session
app.delete('/api/sessions/current', (req, res) => {
  req.logout(() => { res.end(); });
});




//SERVER ACTIVATION
app.listen(port, (err) => {
  if (err)
    console.log(err);
  else
    console.log(`theater-server listening at http://localhost:${port}`);
});
