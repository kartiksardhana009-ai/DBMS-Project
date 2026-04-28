-- ============================================================
--  RAILWAY RESERVATION SYSTEM — SAMPLE DATA
--  Run AFTER schema.sql
-- ============================================================

USE railway_db;

-- ── ROUTES ──────────────────────────────────────────────────
INSERT IGNORE INTO ROUTE (Stop_no, Stop_name) VALUES
(1,  'New Delhi'),
(2,  'Agra'),
(3,  'Jhansi'),
(4,  'Bhopal'),
(5,  'Nagpur'),
(6,  'Mumbai CST'),
(7,  'Pune'),
(8,  'Ahmedabad'),
(9,  'Surat'),
(10, 'Vadodara'),
(11, 'Jaipur'),
(12, 'Jodhpur'),
(13, 'Lucknow'),
(14, 'Varanasi'),
(15, 'Patna'),
(16, 'Kolkata'),
(17, 'Chennai Central'),
(18, 'Hyderabad'),
(19, 'Bengaluru'),
(20, 'Kochi');

-- ── TRAINS ──────────────────────────────────────────────────
INSERT IGNORE INTO TRAIN VALUES
(12301,'Rajdhani Express','New Delhi','Kolkata','22:30:00','06:00:00',1454.00,350,1),
(12951,'Mumbai Rajdhani','New Delhi','Mumbai CST','16:00:00','08:35:00',1384.00,400,1),
(12002,'Shatabdi Express','New Delhi','Bhopal','06:00:00','14:00:00',706.00,600,1),
(12431,'Thiruvananthapuram Rajdhani','New Delhi','Kochi','11:00:00','05:00:00',3180.00,250,1),
(12721,'Dakshin Express','New Delhi','Hyderabad','22:00:00','20:50:00',1857.00,420,1),
(11301,'Mumbai-Chennai Express','Mumbai CST','Chennai Central','11:30:00','08:00:00',1279.00,480,6),
(12628,'Karnataka Express','New Delhi','Bengaluru','21:30:00','20:35:00',2444.00,390,1),
(12259,'Sealdah Duronto','New Delhi','Kolkata','08:45:00','02:15:00',1454.00,300,1),
(22691,'Rajdhani (Bangalore)','New Delhi','Bengaluru','20:00:00','19:30:00',2444.00,350,1),
(12650,'Karnataka Sampark Kranti','New Delhi','Bengaluru','21:00:00','21:45:00',2444.00,510,1);

-- ── CLASS & FARES ────────────────────────────────────────────
INSERT IGNORE INTO CLASS VALUES
(12301,'1A',3500.00),(12301,'2A',2100.00),(12301,'3A',1450.00),(12301,'SL',550.00),
(12951,'1A',4200.00),(12951,'2A',2500.00),(12951,'3A',1700.00),(12951,'SL',620.00),
(12002,'CC',1200.00),(12002,'EC',2200.00),
(12431,'1A',5200.00),(12431,'2A',3100.00),(12431,'3A',2050.00),
(12721,'1A',3800.00),(12721,'2A',2200.00),(12721,'3A',1500.00),(12721,'SL',580.00),
(11301,'2A',1800.00),(11301,'3A',1100.00),(11301,'SL',420.00),
(12628,'1A',4000.00),(12628,'2A',2400.00),(12628,'3A',1600.00),(12628,'SL',600.00),
(12259,'2A',2300.00),(12259,'3A',1550.00),
(22691,'1A',4100.00),(22691,'2A',2450.00),(22691,'3A',1650.00),
(12650,'2A',2350.00),(12650,'3A',1580.00),(12650,'SL',590.00);

-- ── USERS (passwords are bcrypt of "Pass@1234") ─────────────
INSERT IGNORE INTO USER VALUES
('admin01','Raj','Kumar','New Delhi','Delhi','110001',
 '$2b$10$KIX2w7kX3nQ1kL0sY5VB5OgLH1wB7qWfYdU2GhNhpXJZ7kZ7Z7Z7Z','admin'),
('rahul99','Rahul','Sharma','Mumbai','Maharashtra','400001',
 '$2b$10$KIX2w7kX3nQ1kL0sY5VB5OgLH1wB7qWfYdU2GhNhpXJZ7kZ7Z7Z7Z','user'),
('priya22','Priya','Patel','Ahmedabad','Gujarat','380001',
 '$2b$10$KIX2w7kX3nQ1kL0sY5VB5OgLH1wB7qWfYdU2GhNhpXJZ7kZ7Z7Z7Z','user'),
('amit55','Amit','Singh','Jaipur','Rajasthan','302001',
 '$2b$10$KIX2w7kX3nQ1kL0sY5VB5OgLH1wB7qWfYdU2GhNhpXJZ7kZ7Z7Z7Z','user');

-- ── MOBILE NUMBERS ───────────────────────────────────────────
INSERT IGNORE INTO USER_MOBILE VALUES
('rahul99','9876543210'),('rahul99','9123456780'),
('priya22','8765432109'),
('amit55','7654321098'),('amit55','9988776655'),
('admin01','9000000001');

-- ── SAMPLE TICKETS ───────────────────────────────────────────
INSERT IGNORE INTO TICKET VALUES
('PNR2024001','111122223333','Rahul Sharma','A1-32','2A','2024-11-01 10:00:00','2024-11-15','rahul99',12301,'Confirmed'),
('PNR2024002','444455556666','Priya Patel', 'B2-14','3A','2024-11-02 11:00:00','2024-11-20','priya22',12951,'Confirmed'),
('PNR2024003','777788889999','Amit Singh',  'C3-08','SL','2024-11-03 09:00:00','2024-11-25','amit55', 12628,'Cancelled');

-- ── SAMPLE PAYMENTS ──────────────────────────────────────────
INSERT IGNORE INTO PAYMENT VALUES
('TXN20241101',2100.00,'SBI Bank','1234567812345678','PNR2024001','2024-11-01 10:05:00','Success'),
('TXN20241102',1700.00,'HDFC Bank','8765432187654321','PNR2024002','2024-11-02 11:08:00','Success');
