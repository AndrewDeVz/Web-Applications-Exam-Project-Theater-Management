'use strict';

import sqlite from 'sqlite3';

const db = new sqlite.Database('theater.db', (err) => {
    if (err) throw err;
});

export default db;