BEGIN TRANSACTION;

-- USERS TABLE
-- secret for totp --> NULL if totp not used 
-- isAdmin follows boolean logic --> 0 != admin, 1 = admin
CREATE TABLE IF NOT EXISTS "users" (
    "id"            INTEGER PRIMARY KEY AUTOINCREMENT,
    "email"         TEXT NOT NULL UNIQUE,
    "name"          TEXT NOT NULL,
    "salt"          TEXT NOT NULL,
    "hash"          TEXT NOT NULL,
    "secret"        TEXT,
    "lastTotpStep"  INTEGER DEFAULT 0,
    "isAdmin"       INTEGER DEFAULT 0
);

-- SEATS TABLE
CREATE TABLE IF NOT EXISTS "seats" (
    "id"            INTEGER PRIMARY KEY AUTOINCREMENT,
    "row"           TEXT NOT NULL,
    "seatNumber"    INTEGER NOT NULL,
    "category"      TEXT NOT NULL
);

-- RESERVATIONS TABLE
CREATE TABLE IF NOT EXISTS "reservations" (
    "id"            INTEGER PRIMARY KEY AUTOINCREMENT,
    "userId"        INTEGER NOT NULL,
    FOREIGN KEY ("userId") REFERENCES "users"("id")
);

-- RESERVATION_SEATS TABLE
CREATE TABLE IF NOT EXISTS "reservation_seats" (
    "reservationId" INTEGER NOT NULL,
    "seatId"        INTEGER NOT NULL,
    PRIMARY KEY ("reservationId", "seatId"),
    FOREIGN KEY ("reservationId") REFERENCES "reservations"("id"),
    FOREIGN KEY ("seatId") REFERENCES "seats"("id")
);

-- SEAT_RELEASE_LOG TABLE --> prevents re-booking within 40 seconds
CREATE TABLE IF NOT EXISTS "seat_release_log" (
    "seatId"        INTEGER NOT NULL,
    "userId"        INTEGER NOT NULL,
    "releasedAt"    TEXT NOT NULL,
    PRIMARY KEY ("seatId", "userId"),
    FOREIGN KEY ("seatId") REFERENCES "seats"("id"),
    FOREIGN KEY ("userId") REFERENCES "users"("id")
);


-- DB INSERTIONS 
-- NOTE:
-- I decide to insert initial IDs even if they're declared as autoincrement
-- to obtain precise initial values used to initialize the DB.
-- When new values will be added (not initialization), SQL will manage them. 

-- Users
INSERT INTO "users" VALUES (1,'u1@p.it','User 1','123348dusd437840','bddfdc9b092918a7f65297b4ba534dfe306ed4d5d72708349ddadb99b1c526fb','LXBSMDTMSP2I5XFXIYRGFVWSFI',0,1);
INSERT INTO "users" VALUES (2,'u2@p.it','User 2','7732qweydg3sd637','498a8d846eb4efebffc56fc0de16d18905714cf12edf548b8ed7a4afca0f7c1c','LXBSMDTMSP2I5XFXIYRGFVWSFI',0,1);
INSERT INTO "users" VALUES (3,'u3@p.it','User 3','wgb32sge2sh7hse7','09a79c91c41073e7372774fcb114b492b2b42f5e948c61d775ad4f628df0e160',NULL,0,0);
INSERT INTO "users" VALUES (4,'u4@p.it','User 4','safd6523tdwt82et','330f9bd2d0472e3ca8f11d147d01ea210954425a17573d0f6b8240ed503959f8',NULL,0,0);

-- Row A (premium, 8 seats)
INSERT INTO "seats" VALUES (1,'A',1,'premium');
INSERT INTO "seats" VALUES (2,'A',2,'premium');
INSERT INTO "seats" VALUES (3,'A',3,'premium');
INSERT INTO "seats" VALUES (4,'A',4,'premium');
INSERT INTO "seats" VALUES (5,'A',5,'premium');
INSERT INTO "seats" VALUES (6,'A',6,'premium');
INSERT INTO "seats" VALUES (7,'A',7,'premium');
INSERT INTO "seats" VALUES (8,'A',8,'premium');

-- Row B (premium, 8 seats)
INSERT INTO "seats" VALUES (9,'B',1,'premium');
INSERT INTO "seats" VALUES (10,'B',2,'premium');
INSERT INTO "seats" VALUES (11,'B',3,'premium');
INSERT INTO "seats" VALUES (12,'B',4,'premium');
INSERT INTO "seats" VALUES (13,'B',5,'premium');
INSERT INTO "seats" VALUES (14,'B',6,'premium');
INSERT INTO "seats" VALUES (15,'B',7,'premium');
INSERT INTO "seats" VALUES (16,'B',8,'premium');

-- Row C (normal, 10 seats)
INSERT INTO "seats" VALUES (17,'C',1,'normal');
INSERT INTO "seats" VALUES (18,'C',2,'normal');
INSERT INTO "seats" VALUES (19,'C',3,'normal');
INSERT INTO "seats" VALUES (20,'C',4,'normal');
INSERT INTO "seats" VALUES (21,'C',5,'normal');
INSERT INTO "seats" VALUES (22,'C',6,'normal');
INSERT INTO "seats" VALUES (23,'C',7,'normal');
INSERT INTO "seats" VALUES (24,'C',8,'normal');
INSERT INTO "seats" VALUES (25,'C',9,'normal');
INSERT INTO "seats" VALUES (26,'C',10,'normal');

-- Row D (normal, 10 seats)
INSERT INTO "seats" VALUES (27,'D',1,'normal');
INSERT INTO "seats" VALUES (28,'D',2,'normal');
INSERT INTO "seats" VALUES (29,'D',3,'normal');
INSERT INTO "seats" VALUES (30,'D',4,'normal');
INSERT INTO "seats" VALUES (31,'D',5,'normal');
INSERT INTO "seats" VALUES (32,'D',6,'normal');
INSERT INTO "seats" VALUES (33,'D',7,'normal');
INSERT INTO "seats" VALUES (34,'D',8,'normal');
INSERT INTO "seats" VALUES (35,'D',9,'normal');
INSERT INTO "seats" VALUES (36,'D',10,'normal');

-- Row E (normal, 12 seats)
INSERT INTO "seats" VALUES (37,'E',1,'normal');
INSERT INTO "seats" VALUES (38,'E',2,'normal');
INSERT INTO "seats" VALUES (39,'E',3,'normal');
INSERT INTO "seats" VALUES (40,'E',4,'normal');
INSERT INTO "seats" VALUES (41,'E',5,'normal');
INSERT INTO "seats" VALUES (42,'E',6,'normal');
INSERT INTO "seats" VALUES (43,'E',7,'normal');
INSERT INTO "seats" VALUES (44,'E',8,'normal');
INSERT INTO "seats" VALUES (45,'E',9,'normal');
INSERT INTO "seats" VALUES (46,'E',10,'normal');
INSERT INTO "seats" VALUES (47,'E',11,'normal');
INSERT INTO "seats" VALUES (48,'E',12,'normal');

-- Row F (normal, 12 seats)
INSERT INTO "seats" VALUES (49,'F',1,'normal');
INSERT INTO "seats" VALUES (50,'F',2,'normal');
INSERT INTO "seats" VALUES (51,'F',3,'normal');
INSERT INTO "seats" VALUES (52,'F',4,'normal');
INSERT INTO "seats" VALUES (53,'F',5,'normal');
INSERT INTO "seats" VALUES (54,'F',6,'normal');
INSERT INTO "seats" VALUES (55,'F',7,'normal');
INSERT INTO "seats" VALUES (56,'F',8,'normal');
INSERT INTO "seats" VALUES (57,'F',9,'normal');
INSERT INTO "seats" VALUES (58,'F',10,'normal');
INSERT INTO "seats" VALUES (59,'F',11,'normal');
INSERT INTO "seats" VALUES (60,'F',12,'normal');

-- Row G (normal, 12 seats)
INSERT INTO "seats" VALUES (61,'G',1,'normal');
INSERT INTO "seats" VALUES (62,'G',2,'normal');
INSERT INTO "seats" VALUES (63,'G',3,'normal');
INSERT INTO "seats" VALUES (64,'G',4,'normal');
INSERT INTO "seats" VALUES (65,'G',5,'normal');
INSERT INTO "seats" VALUES (66,'G',6,'normal');
INSERT INTO "seats" VALUES (67,'G',7,'normal');
INSERT INTO "seats" VALUES (68,'G',8,'normal');
INSERT INTO "seats" VALUES (69,'G',9,'normal');
INSERT INTO "seats" VALUES (70,'G',10,'normal');
INSERT INTO "seats" VALUES (71,'G',11,'normal');
INSERT INTO "seats" VALUES (72,'G',12,'normal');

-- Row H (normal, 12 seats)
INSERT INTO "seats" VALUES (73,'H',1,'normal');
INSERT INTO "seats" VALUES (74,'H',2,'normal');
INSERT INTO "seats" VALUES (75,'H',3,'normal');
INSERT INTO "seats" VALUES (76,'H',4,'normal');
INSERT INTO "seats" VALUES (77,'H',5,'normal');
INSERT INTO "seats" VALUES (78,'H',6,'normal');
INSERT INTO "seats" VALUES (79,'H',7,'normal');
INSERT INTO "seats" VALUES (80,'H',8,'normal');
INSERT INTO "seats" VALUES (81,'H',9,'normal');
INSERT INTO "seats" VALUES (82,'H',10,'normal');
INSERT INTO "seats" VALUES (83,'H',11,'normal');
INSERT INTO "seats" VALUES (84,'H',12,'normal');

-- Row I (normal, 12 seats)
INSERT INTO "seats" VALUES (85,'I',1,'normal');
INSERT INTO "seats" VALUES (86,'I',2,'normal');
INSERT INTO "seats" VALUES (87,'I',3,'normal');
INSERT INTO "seats" VALUES (88,'I',4,'normal');
INSERT INTO "seats" VALUES (89,'I',5,'normal');
INSERT INTO "seats" VALUES (90,'I',6,'normal');
INSERT INTO "seats" VALUES (91,'I',7,'normal');
INSERT INTO "seats" VALUES (92,'I',8,'normal');
INSERT INTO "seats" VALUES (93,'I',9,'normal');
INSERT INTO "seats" VALUES (94,'I',10,'normal');
INSERT INTO "seats" VALUES (95,'I',11,'normal');
INSERT INTO "seats" VALUES (96,'I',12,'normal');

-- Row J (normal, 12 seats)
INSERT INTO "seats" VALUES (97,'J',1,'normal');
INSERT INTO "seats" VALUES (98,'J',2,'normal');
INSERT INTO "seats" VALUES (99,'J',3,'normal');
INSERT INTO "seats" VALUES (100,'J',4,'normal');
INSERT INTO "seats" VALUES (101,'J',5,'normal');
INSERT INTO "seats" VALUES (102,'J',6,'normal');
INSERT INTO "seats" VALUES (103,'J',7,'normal');
INSERT INTO "seats" VALUES (104,'J',8,'normal');
INSERT INTO "seats" VALUES (105,'J',9,'normal');
INSERT INTO "seats" VALUES (106,'J',10,'normal');
INSERT INTO "seats" VALUES (107,'J',11,'normal');
INSERT INTO "seats" VALUES (108,'J',12,'normal');

-- RESERVATIONS

-- User1 reservation 1: A1, A2, B7, B8  --> ids 1, 2, 15, 16
INSERT INTO "reservations" VALUES (1, 1);
INSERT INTO "reservation_seats" VALUES (1, 1);
INSERT INTO "reservation_seats" VALUES (1, 2);
INSERT INTO "reservation_seats" VALUES (1, 15);
INSERT INTO "reservation_seats" VALUES (1, 16);

-- User1 reservation 2: H8, H9  --> ids 80, 81
INSERT INTO "reservations" VALUES (2, 1);         
INSERT INTO "reservation_seats" VALUES (2, 80);
INSERT INTO "reservation_seats" VALUES (2, 81);

-- User1 reservation 3: E7, E8, E9, H4, H5, H6  --> ids 43, 44, 45, 76, 77, 78
INSERT INTO "reservations" VALUES (5, 1);
INSERT INTO "reservation_seats" VALUES (5, 43);
INSERT INTO "reservation_seats" VALUES (5, 44);
INSERT INTO "reservation_seats" VALUES (5, 45);
INSERT INTO "reservation_seats" VALUES (5, 76);
INSERT INTO "reservation_seats" VALUES (5, 77);
INSERT INTO "reservation_seats" VALUES (5, 78);

-- User1 reservation 4: I9, I10, I11, I12  --> ids 93, 94, 95, 96
INSERT INTO "reservations" VALUES (6, 1);
INSERT INTO "reservation_seats" VALUES (6, 93);
INSERT INTO "reservation_seats" VALUES (6, 94);
INSERT INTO "reservation_seats" VALUES (6, 95);
INSERT INTO "reservation_seats" VALUES (6, 96);



-- User3 reservation 1: F2, F3,  F4, F5  --> ids 50, 51, 52, 53 
INSERT INTO "reservations" VALUES (3, 3);        
INSERT INTO "reservation_seats" VALUES (3, 50);
INSERT INTO "reservation_seats" VALUES (3, 51);
INSERT INTO "reservation_seats" VALUES (3, 52);
INSERT INTO "reservation_seats" VALUES (3, 53);

-- User3 reservation 2: A5, D4, D5  --> ids 5, 30, 31
INSERT INTO "reservations" VALUES (4, 3);
INSERT INTO "reservation_seats" VALUES (4, 5);
INSERT INTO "reservation_seats" VALUES (4, 30);
INSERT INTO "reservation_seats" VALUES (4, 31);

-- User3 reservation 3: G1, G2, G3, G4  --> ids 61, 62, 63, 64
INSERT INTO "reservations" VALUES (7, 3);
INSERT INTO "reservation_seats" VALUES (7, 61);
INSERT INTO "reservation_seats" VALUES (7, 62);
INSERT INTO "reservation_seats" VALUES (7, 63);
INSERT INTO "reservation_seats" VALUES (7, 64);

-- User3 reservation 4: J3, J4, J5  --> ids 99, 100, 101
INSERT INTO "reservations" VALUES (8, 3);
INSERT INTO "reservation_seats" VALUES (8, 99);
INSERT INTO "reservation_seats" VALUES (8, 100);
INSERT INTO "reservation_seats" VALUES (8, 101);


COMMIT;
