const URL = 'http://localhost:3001/api';


//SEATS

//GET /api/seats
//returns all seats with their status
async function getAllSeats() {
  let response;
  try {
    response = await fetch(URL + '/seats');
  } catch {
    throw { error: 'Cannot communicate with the server.' };
  }
  const seats = await response.json();
  if (response.ok) {
    return seats.map((s) => ({
      id: s.id, row: s.row, seatNumber: s.seatNumber, category: s.category, status: s.status
    }));
  } else {
    throw seats; //object from the server with error info
  }
}


//RESERVATIONS

//GET /api/reservations
//returns the reservations of the logged-in user
async function getMyReservations() {
  let response;
  try {
    response = await fetch(URL + '/reservations', { credentials: 'include' });
  } catch {
    throw { error: 'Cannot communicate with the server.' };
  }
  const reservations = await response.json();
  if (response.ok) {
    return reservations;
  } else {
    throw reservations; //object from the server with error info
  }
}

//GET /api/reservations/all (admin + TOTP)
//returns every reservation with owner name and email
async function getAllReservations() {
  let response;
  try {
    response = await fetch(URL + '/reservations/all', { credentials: 'include' });
  } catch {
    throw { error: 'Cannot communicate with the server.' };
  }
  const reservations = await response.json();
  if (response.ok) {
    return reservations;
  } else {
    throw reservations; //object from the server with error info
  }
}

//POST /api/reservations
//creates a reservation 
//payload can be { seatIds: [...] } for MANUAL or { count, category } for AUTOMATIC 
//returns the new reservation id
function createReservation(payload) {
  return new Promise((resolve, reject) => {
    fetch(URL + '/reservations', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }).then((response) => {
      if (response.ok) {
        response.json()
          .then((res) => resolve(res))
          .catch(() => { reject({ error: "Cannot parse server response." }); });
      } else {
        //analyze the cause of error
        response.json()
          .then((message) => { reject(message); }) //error message in the response body
          .catch(() => { reject({ error: "Cannot parse server response." }); });
      }
    }).catch(() => { reject({ error: "Cannot communicate with the server." }); }); //connection errors
  });
}

//PUT /api/reservations/<id>
//replaces the whole seat set of a reservation with seatIds
function updateReservation(reservationId, seatIds) {
  return new Promise((resolve, reject) => {
    fetch(URL + `/reservations/${reservationId}`, {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ seatIds: seatIds }),
    }).then((response) => {
      if (response.ok) {
        resolve(null);
      } else {
        //analyze the cause of error
        response.json()
          .then((message) => { reject(message); }) //error message in the response body
          .catch(() => { reject({ error: "Cannot parse server response." }); });
      }
    }).catch(() => { reject({ error: "Cannot communicate with the server." }); }); //connection errors
  });
}

//DELETE /api/reservations/<id>
function deleteReservation(reservationId) {
  return new Promise((resolve, reject) => {
    fetch(URL + `/reservations/${reservationId}`, {
      method: 'DELETE',
      credentials: 'include',
    }).then((response) => {
      if (response.ok) {
        resolve(null);
      } else {
        //analyze the cause of error
        response.json()
          .then((message) => { reject(message); }) //error message in the response body
          .catch(() => { reject({ error: "Cannot parse server response." }); }); 
      }
    }).catch(() => { reject({ error: "Cannot communicate with the server." }); }); //connection errors
  });
}


//AUTH

//POST /api/sessions (login)
async function logIn(credentials) {
  const response = await fetch(URL + '/sessions', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(credentials),
  });
  if (response.ok) {
    const user = await response.json();
    return user;
  } else {
    const errDetail = await response.json();
    throw errDetail.error;
  }
}

//DELETE /api/sessions/current (logout)
async function logOut() {
  await fetch(URL + '/sessions/current', {
    method: 'DELETE',
    credentials: 'include'
  });
}

//GET /api/sessions/current
//returns the current user info, or throws if not authenticated
async function getUserInfo() {
  let response;
  try {
    response = await fetch(URL + '/sessions/current', {
      credentials: 'include'
    });
  } catch {
    throw { error: 'Cannot communicate with the server.' };
  }
  const userInfo = await response.json();
  if (response.ok) {
    return userInfo;
  } else {
    throw userInfo; //object from the server with error info
  }
}

//POST /api/login-totp
//verifies the 6-digit TOTP code for the current admin session
function totpVerify(totpCode) {
  return new Promise((resolve, reject) => {
    fetch(URL + '/login-totp', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code: totpCode }),
    }).then((response) => {
      if (response.ok) {
        response.json()
          .then(() => resolve())
          .catch(() => { reject({ error: "Cannot parse server response." }); });
      } else {
        //analyze the cause of error
        response.json()
          .then((message) => { reject(message); }) //error message in the response body
          .catch(() => { reject({ error: "Cannot parse server response." }); });
      }
    }).catch(() => { reject({ error: "Cannot communicate with the server." }); }); //connection errors
  });
}


const API = {
  getAllSeats,
  getMyReservations, getAllReservations, createReservation, updateReservation, deleteReservation,
  logIn, logOut, getUserInfo, totpVerify
};
export default API;
