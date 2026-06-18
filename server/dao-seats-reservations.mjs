'use strict';

import dayjs from 'dayjs';
import db from './db.mjs';

//Prevention for re-booking after seats realease
const rebookingWaiting = 40;

//SEATS

//return the list of seats, specifying if reserved or free  
const getAllSeats = () => {
    return new Promise((resolve, reject) => {
        //take seats information from db and check if the seat is taken using reservation_seats table (left join)
        const sql = `SELECT s.id, s.row, s.seatNumber, s.category, rs.seatId AS takenSeatId
            FROM seats s
            LEFT JOIN reservation_seats rs ON s.id = rs.seatId
            ORDER BY s.row, s.seatNumber`;
        
        db.all(sql, [], (err, rows) => {
            if (err) {
                reject(err);
            } else {
                const seats = rows.map(row => ({
                    id: row.id,
                    row: row.row,
                    seatNumber: row.seatNumber,
                    category: row.category,
                    status: row.takenSeatId ? 'reserved' : 'free'
                }));
                resolve(seats);
            }
        });

    });
};

//return seats given IDs
//I decided to use multiple IDs because a reseravtion can have more seats
const getSeatsByIds = (seatIds) => {
    return new Promise((resolve, reject) => {
        
        if (seatIds.length === 0) {
            resolve([]);
            return;
        }

        //seatIds = [1,2,3] (so 3 IDs) --> return string "?, ?, ?"
        const placeholders = seatIds.map(() => '?').join(',');
        const sql = `SELECT * FROM seats WHERE id IN (${placeholders})`;

        db.all(sql, seatIds, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};

//return not taken seats specifying premium or normal 
const getFreeSeatsByCategory = (category) => {
    return new Promise((resolve, reject) => {
        
        const sql = `SELECT s.id, s.row, s.seatNumber, s.category
            FROM seats s
            WHERE s.category = ? AND s.id NOT IN (SELECT seatId FROM reservation_seats)
            ORDER BY s.row, s.seatNumber`
        ;

        db.all(sql, [category], (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
};



// RESERVATIONS

//get all reservations and related info
const getAllReservations = () => {
    return new Promise((resolve, reject) => {

        //single query joining reservations, their owner and their seats
        //NOTE: here is important to do the join with the owner because
        //      this function is used by the admin to see all reservations.
        //      Without that join the admin would see just the owner_id and 
        //      he has to search it into the DB --> very impractical in my opinion

        const sql = `SELECT r.id AS reservationId, r.userId, u.name AS userName, u.email AS userEmail,
                        s.id AS seatId, s.row, s.seatNumber, s.category
            FROM reservations r
            JOIN users u ON r.userId = u.id
            LEFT JOIN reservation_seats rs ON r.id = rs.reservationId
            LEFT JOIN seats s ON rs.seatId = s.id
            ORDER BY r.id, s.row, s.seatNumber`
        ;

        db.all(sql, [], (err, rows) => {

            if (err) {
                reject(err);
                return;
            }

            //no reservations scenario
            if (rows.length === 0) {
                resolve([]);
                return;
            }

            //using JOIN many rows share the same reservationId (same res, different seats)
            //map to extraxt res.id, Set to remove duplicates, ... to create an object from the set
            const reservationIds = [...new Set(rows.map(row => row.reservationId))];

            //rebuild one object per reservation grouping its seats
            const result = reservationIds.map(id => {
                //all the rows belonging to this reservation
                const resRows = rows.filter(row => row.reservationId === id);
                return {
                    id: id,
                    userId: resRows[0].userId,
                    userName: resRows[0].userName,
                    userEmail: resRows[0].userEmail,
                    seats: resRows.filter(row => row.seatId).map(row => (
                        { id: row.seatId, row: row.row, seatNumber: row.seatNumber, category: row.category })
                    )
                };
            });

            resolve(result);
        });
    });
};


const getReservationById = (reservationId) => {
    return new Promise((resolve, reject) => {

        //single query joining the reservation with its seats
        //used for server-side checks that work on ids --> no need to show owner username
        const sql = `SELECT r.id AS reservationId, r.userId,
                s.id AS seatId, s.row, s.seatNumber, s.category
            FROM reservations r
            LEFT JOIN reservation_seats rs ON r.id = rs.reservationId
            LEFT JOIN seats s ON rs.seatId = s.id
            WHERE r.id = ?
            ORDER BY s.row, s.seatNumber`
        ;

        db.all(sql, [reservationId], (err, rows) => {

            if (err) {
                reject(err);
                return;
            }

            //reservation not found scenario
            if (rows.length === 0) {
                resolve(undefined);
                return;
            }

            //the reservation info is identical on every row, while seats are different
            const result = {
                id: rows[0].reservationId,
                userId: rows[0].userId,
                seats: rows.filter(row => row.seatId).map(row => (
                    { id: row.seatId, row: row.row, seatNumber: row.seatNumber, category: row.category })
                )
            };

            resolve(result);
        });
    });
};

//get the reservations of a single user, each with the list of its seats
const getReservationsByUser = (userId) => {
    return new Promise((resolve, reject) => {

        //single query joining the reservation with its seats for one user
        //used by the user, no need to show the owner (himself)
        const sql = `SELECT r.id AS reservationId, r.userId, s.id AS seatId, s.row, s.seatNumber, s.category
            FROM reservations r
            LEFT JOIN reservation_seats rs ON r.id = rs.reservationId
            LEFT JOIN seats s ON rs.seatId = s.id
            WHERE r.userId = ?
            ORDER BY r.id, s.row, s.seatNumber`
        ;

        db.all(sql, [userId], (err, rows) => {

            if (err) {
                reject(err);
                return;
            }

            //no reservations scenario
            if (rows.length === 0) {
                resolve([]);
                return;
            }

            //using JOIN many rows share the same reservationId (same res, different seats)
            //map to extraxt res.id, Set to remove duplicates, ... to create an object from the set
            const reservationIds = [...new Set(rows.map(row => row.reservationId))];

            //rebuild one object per reservation grouping its seats
            const result = reservationIds.map(id => {
                //all the rows belonging to this reservation
                const resRows = rows.filter(row => row.reservationId === id);
                return {
                    id: id,
                    userId: resRows[0].userId,
                    seats: resRows.filter(row => row.seatId).map(row => 
                        ({ id: row.seatId, row: row.row, seatNumber: row.seatNumber, category: row.category })
                    )
                };
            });

            resolve(result);
        });
    });
};


//returns the ids of all seats currently reserved
//will be used to detect conflicts BEFORE inserting a new reservation
const getReservedSeatIds = () => {
    return new Promise((resolve, reject) => {
        const sql = 'SELECT seatId FROM reservation_seats';
        db.all(sql, [], (err, rows) => {
            if (err) reject(err);
            else resolve(rows.map(r => r.seatId));
        });
    });
};

//returns the seat ids that belong to one reservation
//will be used during update to compute which seats are being added and which are being removed
const getSeatIdsByReservation = (reservationId) => {
    return new Promise((resolve, reject) => {
        const sql = 'SELECT seatId FROM reservation_seats WHERE reservationId = ?';
        db.all(sql, [reservationId], (err, rows) => {
            if (err) reject(err);
            else resolve(rows.map(r => r.seatId));
        });
    });
};


//creates a new reservation owned by userId reserving the seatIds.
//the caller (index.mjs) has already validated availability and cooldown
//steps to implement:
//1. INSERT into reservations --> the DB assigns the new id (this.lastID)
//2. INSERT one row per seat into reservation_seats
//3. Clear any waiting entries for these (user, seat) pairs
//IMPORTANT NOTE: for simplicity, it is assumed by specification that 
//     between one query and another during the execution of the code 
//     that corresponds to a server API, no changes occur to the DB.
 
const createReservation = (userId, seatIds) => {
    return new Promise((resolve, reject) => {

        if (seatIds.length === 0) {
            reject(new Error('Cannot create a reservation with no seats'));
            return;
        }      
        
        //STEP 1: query to insert the reservation --> id autoincrements in DB
        const sqlInsertRes = `INSERT INTO reservations (userId) VALUES (?)`;

        db.run(sqlInsertRes, [userId], function (err) {

            if (err) {
                reject(err);
                return;
            }

            const newReservationId = this.lastID;   //autoincremented ID

            //build a single multi-row insert --> one "(?, ?)" group per seat
            //example: considering 3 seats --> "VALUES (?,?), (?,?), (?,?)"
            const valuesPlaceholders = seatIds.map(() => '(?, ?)').join(', ');
            const sqlInsertSeats = `INSERT INTO reservation_seats (reservationId, seatId) VALUES ${valuesPlaceholders}`;

            //obtain an array like [resId, seat1, resId, seat2, ...]
            const params = [];
            seatIds.forEach(seatId => {
                params.push(newReservationId, seatId);
            });

            //STEP 2: this runs INSERT ... VALUES (resId, seat1), (resId, seat2) ...
            db.run(sqlInsertSeats, params, (err) => {

                if (err) {
                    reject(err);
                    return;
                }

                //remove waiting rows for the seats just (re)booked
                const placeholders = seatIds.map(() => '?').join(',');
                const sqlClean = `DELETE FROM seat_release_log WHERE userId = ? AND seatId IN (${placeholders})`;

                //STEP 3: DELETE doesn't return any error if entries are not found (if seats have been not previously released)
                //just do nothing, it's ok
                db.run(sqlClean, [userId, ...seatIds], (err) => {
                    if (err) {
                        reject(err);
                    } else {
                        resolve(newReservationId);
                    }
                });

            });

        });
    });
};


//replace reservation with a new one
//1. remove old seats
//2. log old seats as 40s waitingTime seats
//3. add new seats 
//4. clean log 
//NOTE1: the validity of newSeatIds (existence, availability and rebookingWaitingTime) is checked by the caller BEFORE this runs
//NOTE2: specification says no DB changes between one query and another one 
const updateReservation = (reservationId, userId, newSeatIds, oldSeatIds) => {

    //seats to remove (in old but not in new) and to add (in new but not in old)
    const removedSeatIds = oldSeatIds.filter(id => !newSeatIds.includes(id));
    const addedSeatIds = newSeatIds.filter(id => !oldSeatIds.includes(id));

    const now = dayjs().toISOString(); //need timestamp to compare seconds

    //STEP1
    const removeSeats = () => {
        return new Promise((resolve, reject) => {

            //nothing to remove: resolve immediately
            if (removedSeatIds.length === 0) {
                resolve();
                return;
            }

            const placeholders = removedSeatIds.map(() => '?').join(',');
            const sql = `DELETE FROM reservation_seats WHERE reservationId = ? AND seatId IN (${placeholders})`;

            db.run(sql, [reservationId, ...removedSeatIds], (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    };

    //STEP2
    const logReleased = () => {
        return new Promise((resolve, reject) => {

            //nothing released: resolve immediately
            if (removedSeatIds.length === 0) {
                resolve();
                return;
            }

            //one "(?, ?, ?)" group per released seat
            const placeholders = removedSeatIds.map(() => '(?, ?, ?)').join(', ');
            const sql = `INSERT OR REPLACE INTO seat_release_log (seatId, userId, releasedAt) VALUES ${placeholders}`;

            //[seat1, userId, now,     seat2, userId, now,     ...]
            const params = [];
            removedSeatIds.forEach(seatId => {
                params.push(seatId, userId, now);
            });

            db.run(sql, params, (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    };

    //STEP3
    const addSeats = () => {
        return new Promise((resolve, reject) => {

            //nothing to add: resolve immediately
            if (addedSeatIds.length === 0) {
                resolve();
                return;
            }

            //one "(?, ?)" group per seat -> "VALUES (?,?), (?,?), ..." as before
            const placeholders = addedSeatIds.map(() => '(?, ?)').join(', ');
            const sql = `INSERT INTO reservation_seats (reservationId, seatId) VALUES ${placeholders}`;

            //[resId, seat1,    resId, seat2,    ...]
            const params = [];
            addedSeatIds.forEach(seatId => {
                params.push(reservationId, seatId);
            });

            db.run(sql, params, (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    };

    //STEP4
    const cleanLog = () => {
        return new Promise((resolve, reject) => {

            //nothing added: resolve immediately
            if (addedSeatIds.length === 0) {
                resolve();
                return;
            }

            const placeholders = addedSeatIds.map(() => '?').join(',');
            const sql = `DELETE FROM seat_release_log WHERE userId = ? AND seatId IN (${placeholders})`;

            db.run(sql, [userId, ...addedSeatIds], (err) => {
                if (err) {
                    reject(err);
                } else {
                    resolve();
                }
            });
        });
    };


    //implement sequence of steps
    return removeSeats()
        .then(() => logReleased())
        .then(() => addSeats())
        .then(() => cleanLog());
};


//delete a reservation and log all its seats as released (40s waiting)
//1. read the seat ids of the reservation --> needed for the release log
//2. delete the link rows from reservation_seats
//3. delete the reservation row
//4. log every released seat
const deleteReservation = (reservationId, userId) => {
    return new Promise((resolve, reject) => {

        //STEP 1
        const sqlGetSeats = `SELECT seatId FROM reservation_seats WHERE reservationId = ?`;

        db.all(sqlGetSeats, [reservationId], (err, rows) => {

            if (err) {
                reject(err);
                return;
            }

            const seatIds = rows.map(r => r.seatId);

            //STEP 2
            const sqlDeleteSeats = `DELETE FROM reservation_seats WHERE reservationId = ?`;

            db.run(sqlDeleteSeats, [reservationId], (err) => {

                if (err) {
                    reject(err);
                    return;
                }

                //STEP 3
                const sqlDeleteRes = `DELETE FROM reservations WHERE id = ?`;

                db.run(sqlDeleteRes, [reservationId], (err) => {

                    if (err) {
                        reject(err);
                        return;
                    }

                    //no seats to log scenario --> return and no step4
                    if (seatIds.length === 0) {
                        resolve();
                        return;
                    }

                    //STEP 4
                    const now = dayjs().toISOString();
                    const placeholders = seatIds.map(() => '(?, ?, ?)').join(', ');
                    const sqlLog = `INSERT OR REPLACE INTO seat_release_log (seatId, userId, releasedAt) VALUES ${placeholders}`
                    ;

                    //[seat1, userId, now,      seat2, userId, now,     ...]
                    const params = [];
                    seatIds.forEach(seatId => {
                        params.push(seatId, userId, now);
                    });

                    db.run(sqlLog, params, (err) => {
                        if (err) {
                            reject(err);
                        } else {
                            resolve();
                        }
                    });
                });
            });
        });
    });
};


//SEAT RELEASE LOG
//returns seatIds that THIS user cannot book yet because previously relesead
const checkWaitingTime = (userId, seatIds) => {
    return new Promise((resolve, reject) => {

        if (seatIds.length === 0) { 
            resolve([]); 
            return; 
        }

        const placeholders = seatIds.map(() => '?').join(',');
        const sql = `SELECT seatId, releasedAt FROM seat_release_log WHERE userId = ? AND seatId IN (${placeholders})`;

        db.all(sql, [userId, ...seatIds], (err, rows) => {
            
            if (err) { 
                reject(err); 
                return; 
            }

            const now = dayjs();
            const blocked = rows.filter(r => now.diff(dayjs(r.releasedAt), 'second') < rebookingWaiting)
                .map(r => r.seatId);

            resolve(blocked);
        });
    });
};


export default {
    getAllSeats,
    getSeatsByIds,
    getFreeSeatsByCategory,
    
    getReservationsByUser,
    getAllReservations,
    getReservationById,
    getReservedSeatIds,
    getSeatIdsByReservation,
    createReservation,
    updateReservation,
    deleteReservation,
    
    checkWaitingTime
};
