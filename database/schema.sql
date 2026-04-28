-- ============================================================
--  RAILWAY RESERVATION SYSTEM — DATABASE SCHEMA
--  Engine: MySQL 8.x
--  Run this file first, then sample_data.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS railway_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE railway_db;

-- ──────────────────────────────────────────
-- 1. ROUTE  (must exist before TRAIN refs it)
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS ROUTE (
  Stop_no   INT          NOT NULL AUTO_INCREMENT,
  Stop_name VARCHAR(100) NOT NULL,
  PRIMARY KEY (Stop_no)
);

-- ──────────────────────────────────────────
-- 2. USER
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS USER (
  Username  VARCHAR(50)  NOT NULL,
  F_Name    VARCHAR(50)  NOT NULL,
  L_Name    VARCHAR(50)  NOT NULL,
  City      VARCHAR(60)  NOT NULL,
  State     VARCHAR(60)  NOT NULL,
  PinCode   CHAR(6)      NOT NULL,
  Password  VARCHAR(255) NOT NULL,   -- hashed with bcrypt
  Role      ENUM('user','admin') NOT NULL DEFAULT 'user',
  PRIMARY KEY (Username)
);

-- ──────────────────────────────────────────
-- 3. USER_MOBILE
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS USER_MOBILE (
  Username  VARCHAR(50) NOT NULL,
  Mobile_no VARCHAR(15) NOT NULL,
  PRIMARY KEY (Username, Mobile_no),
  CONSTRAINT fk_mobile_user
    FOREIGN KEY (Username) REFERENCES USER(Username)
    ON DELETE CASCADE ON UPDATE CASCADE
);

-- ──────────────────────────────────────────
-- 4. TRAIN
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS TRAIN (
  Train_no       INT          NOT NULL,
  Train_name     VARCHAR(100) NOT NULL,
  Source         VARCHAR(100) NOT NULL,
  Destination    VARCHAR(100) NOT NULL,
  Arr_time       TIME         NOT NULL,
  Dep_time       TIME         NOT NULL,
  Distance       DECIMAL(8,2) NOT NULL,
  Seat_available INT          NOT NULL DEFAULT 0,
  Stop_no        INT          NOT NULL,
  PRIMARY KEY (Train_no),
  CONSTRAINT fk_train_route
    FOREIGN KEY (Stop_no) REFERENCES ROUTE(Stop_no)
    ON UPDATE CASCADE
);

-- ──────────────────────────────────────────
-- 5. CLASS
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS CLASS (
  Train_no   INT         NOT NULL,
  Class_type VARCHAR(20) NOT NULL,
  Fare       DECIMAL(8,2) NOT NULL,
  PRIMARY KEY (Train_no, Class_type),
  CONSTRAINT fk_class_train
    FOREIGN KEY (Train_no) REFERENCES TRAIN(Train_no)
    ON DELETE CASCADE ON UPDATE CASCADE
);

-- ──────────────────────────────────────────
-- 6. TICKET
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS TICKET (
  PNR_No         VARCHAR(20)  NOT NULL,
  Passenger_id   VARCHAR(20)  NOT NULL,   -- Aadhaar / Passport etc.
  Passenger_name VARCHAR(100) NOT NULL,
  Seat_no        VARCHAR(10)  NOT NULL,
  Class_type     VARCHAR(20)  NOT NULL,
  Date_time      DATETIME     NOT NULL,
  Journey_date   DATE         NOT NULL,
  Username       VARCHAR(50)  NOT NULL,
  Train_no       INT          NOT NULL,
  Status         ENUM('Confirmed','Waitlisted','Cancelled') NOT NULL DEFAULT 'Confirmed',
  PRIMARY KEY (PNR_No),
  CONSTRAINT fk_ticket_user
    FOREIGN KEY (Username) REFERENCES USER(Username)
    ON UPDATE CASCADE,
  CONSTRAINT fk_ticket_train
    FOREIGN KEY (Train_no) REFERENCES TRAIN(Train_no)
    ON UPDATE CASCADE
);

-- ──────────────────────────────────────────
-- 7. PAYMENT
-- ──────────────────────────────────────────
CREATE TABLE IF NOT EXISTS PAYMENT (
  Transaction_ID VARCHAR(20)   NOT NULL,
  Amount         DECIMAL(10,2) NOT NULL,
  Bank           VARCHAR(60)   NOT NULL,
  Card_no        CHAR(16)      NOT NULL,
  PNR_No         VARCHAR(20)   NOT NULL,
  Payment_time   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  Status         ENUM('Success','Failed','Refunded') NOT NULL DEFAULT 'Success',
  PRIMARY KEY (Transaction_ID),
  UNIQUE KEY uq_payment_pnr (PNR_No),
  CONSTRAINT fk_payment_ticket
    FOREIGN KEY (PNR_No) REFERENCES TICKET(PNR_No)
    ON UPDATE CASCADE
);

-- ──────────────────────────────────────────
-- Useful VIEW: booking summary for admin
-- ──────────────────────────────────────────
CREATE OR REPLACE VIEW v_booking_summary AS
SELECT
  t.PNR_No,
  t.Passenger_name,
  t.Class_type,
  t.Seat_no,
  t.Journey_date,
  t.Status        AS Ticket_Status,
  tr.Train_name,
  tr.Source,
  tr.Destination,
  u.Username,
  CONCAT(u.F_Name,' ',u.L_Name) AS Full_Name,
  p.Transaction_ID,
  p.Amount,
  p.Bank,
  p.Status        AS Payment_Status
FROM TICKET t
JOIN TRAIN  tr ON t.Train_no  = tr.Train_no
JOIN USER   u  ON t.Username  = u.Username
LEFT JOIN PAYMENT p ON t.PNR_No = p.PNR_No;
