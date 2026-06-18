'use strict';

import crypto from 'crypto';
import db from './db.mjs';

//construct user object using DB data
const buildUser = (row) => {
    return {
        id: row.id,
        email: row.email,
        name: row.name,
        isAdmin: row.isAdmin === 1, //converting db's value 0/1 in boolean value
        canDoTotp: row.secret ? true : false,
        secret: row.secret, //keeping secret in the structure for the server TOTP check,
                            //but it's never sent to the client
        lastTotpStep: row.lastTotpStep
    };
};

//get a user by email and verify the password (using hashes)
const getUser = (email, password) => {
    return new Promise((resolve, reject) => {

        const sql = `SELECT * FROM users WHERE email = ?`;

        db.get(sql, [email], (err, row) => {

            if (err) {
                reject(err);
                return;
            }

            //email not found scenario
            if (row === undefined) {
                //here I resolve with false and 
                //NOT with an object like {error:"User NOT FOUND!"}
                //because I'll use passport.deserializeUser with 
                //a check on true/false condition on user 
                resolve(false);
                return;
            }

            //verify password comparing hashes
            const salt = row.salt;
            crypto.scrypt(password, salt, 32, (err, hashedPassword) => {

                if (err) {
                    reject(err);
                    return;
                }

                const storedHash = Buffer.from(row.hash, 'hex');

                //timingSafeEqual prevents timing attacks
                //NOTE: timingSafeEqual, if hashes lengths are not equal, throw an exception and not false condition
                //      and this can cause a crash. So I use another check on hashes lenghts.
                if (storedHash.length !== hashedPassword.length || !crypto.timingSafeEqual(storedHash, hashedPassword)) {
                    //wrong password scenario
                    resolve(false);
                } else {
                    resolve(buildUser(row));
                }
            });
        });
    });
};

//get a user by id
const getUserById = (id) => {
    return new Promise((resolve, reject) => {

        const sql = `SELECT * FROM users WHERE id = ?`;

        db.get(sql, [id], (err, row) => {

            if (err) {
                reject(err);
                return;
            }

            //id not found scenario
            if (row === undefined) {
                resolve(false); //false for passport.deserializeUser as before
                return;
            }

            resolve(buildUser(row));
        });
    });
};

//store the last accepted TOTP step for anti-replay
const updateLastTotpStep = (userId, lastTotpStep) => {
    return new Promise((resolve, reject) => {

        const sql = `UPDATE users SET lastTotpStep = ? WHERE id = ?`;

        db.run(sql, [lastTotpStep, userId], function (err) {
            if (err) reject(err);
            //if (this.changes !== 1) resolve({error: 'User not found.'}) 
            // --> this part would never be reached, because in my /api/login-totp
            //     only TOTP-authenticated users are able to call this function
            else resolve(this.changes);
        });
    });
};


export default {
    getUser,
    getUserById,
    updateLastTotpStep
};
