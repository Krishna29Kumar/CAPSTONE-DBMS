-- ============================================================================
-- Migration 001: Create Dedicated Database and Core Tables
-- Project: Village Health and Vaccination Tracker
-- Engine: MySQL 8.4+ / InnoDB (macOS ARM64 Compatible)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS village_health
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE village_health;

-- 1. Districts table (Top-level administrative boundary)
CREATE TABLE IF NOT EXISTS districts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(20) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 2. Blocks / Talukas table (Belongs to a District)
CREATE TABLE IF NOT EXISTS blocks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  district_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_blocks_district
    FOREIGN KEY (district_id) REFERENCES districts(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT uq_district_block UNIQUE (district_id, name),
  INDEX idx_blocks_district (district_id)
) ENGINE=InnoDB;

-- 3. Villages table (Belongs to a Block)
CREATE TABLE IF NOT EXISTS villages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  block_id INT NOT NULL,
  name VARCHAR(120) NOT NULL,
  population INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_villages_block
    FOREIGN KEY (block_id) REFERENCES blocks(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT uq_block_village UNIQUE (block_id, name),
  INDEX idx_villages_block (block_id)
) ENGINE=InnoDB;

-- 4. Households table (Belongs to a Village)
CREATE TABLE IF NOT EXISTS households (
  id INT AUTO_INCREMENT PRIMARY KEY,
  village_id INT NOT NULL,
  household_code VARCHAR(30) UNIQUE NOT NULL,
  head_name VARCHAR(150),
  phone VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_households_village
    FOREIGN KEY (village_id) REFERENCES villages(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_households_village (village_id)
) ENGINE=InnoDB;

-- 5. Members table (Individuals in a Household)
CREATE TABLE IF NOT EXISTS members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  household_id INT NOT NULL,
  first_name VARCHAR(80) NOT NULL,
  last_name VARCHAR(80) NOT NULL,
  gender ENUM('female', 'male', 'other') NOT NULL,
  date_of_birth DATE NOT NULL,
  relationship ENUM('head', 'spouse', 'son', 'daughter', 'parent', 'other') NOT NULL,
  blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NULL,
  pregnant TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_members_household
    FOREIGN KEY (household_id) REFERENCES households(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_members_household (household_id),
  INDEX idx_members_dob (date_of_birth)
) ENGINE=InnoDB;

-- 6. Vaccines catalog table
CREATE TABLE IF NOT EXISTS vaccines (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  code VARCHAR(20) UNIQUE NOT NULL,
  recommended_age_days INT NOT NULL DEFAULT 0,
  recommended_age_months INT NOT NULL DEFAULT 0,
  total_doses INT NOT NULL,
  gap_days INT NOT NULL DEFAULT 0,
  active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 7. Users table (Authentication and role scoping)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(190) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user', 'doctor', 'manager', 'dm') NOT NULL,
  household_id INT NULL,
  member_id INT NULL,
  village_id INT NULL,
  block_id INT NULL,
  district_id INT NULL,
  active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_household
    FOREIGN KEY (household_id) REFERENCES households(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_users_member
    FOREIGN KEY (member_id) REFERENCES members(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_users_village
    FOREIGN KEY (village_id) REFERENCES villages(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_users_block
    FOREIGN KEY (block_id) REFERENCES blocks(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_users_district
    FOREIGN KEY (district_id) REFERENCES districts(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_users_role (role),
  INDEX idx_users_village (village_id),
  INDEX idx_users_block (block_id),
  INDEX idx_users_district (district_id)
) ENGINE=InnoDB;

-- 8. Dose records (Administered / recorded vaccine doses)
CREATE TABLE IF NOT EXISTS dose_records (
  id INT AUTO_INCREMENT PRIMARY KEY,
  member_id INT NOT NULL,
  vaccine_id INT NOT NULL,
  dose_number INT NOT NULL,
  date_given DATE NOT NULL,
  given_by INT NULL,
  batch_no VARCHAR(60),
  status ENUM('given', 'missed') NOT NULL DEFAULT 'given',
  remarks TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_dose_member
    FOREIGN KEY (member_id) REFERENCES members(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_dose_vaccine
    FOREIGN KEY (vaccine_id) REFERENCES vaccines(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_dose_given_by
    FOREIGN KEY (given_by) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT uq_member_vaccine_dose UNIQUE (member_id, vaccine_id, dose_number),
  INDEX idx_dose_date (date_given),
  INDEX idx_dose_vaccine (vaccine_id)
) ENGINE=InnoDB;

-- 9. Vaccination camps (Community outreach events)
CREATE TABLE IF NOT EXISTS vaccination_camps (
  id INT AUTO_INCREMENT PRIMARY KEY,
  village_id INT NOT NULL,
  camp_date DATE NOT NULL,
  organized_by INT NOT NULL,
  title VARCHAR(150),
  status ENUM('scheduled', 'completed', 'cancelled') DEFAULT 'scheduled',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_camps_village
    FOREIGN KEY (village_id) REFERENCES villages(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_camps_organizer
    FOREIGN KEY (organized_by) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_camps_village_date (village_id, camp_date)
) ENGINE=InnoDB;

-- 10. Appointments table (Doctor consultations & bookings)
CREATE TABLE IF NOT EXISTS appointments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  member_id INT NOT NULL,
  doctor_id INT NOT NULL,
  vaccine_id INT NOT NULL,
  appointment_date DATETIME NOT NULL,
  status ENUM('booked', 'completed', 'missed', 'cancelled') DEFAULT 'booked',
  notes VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_appts_member
    FOREIGN KEY (member_id) REFERENCES members(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_appts_doctor
    FOREIGN KEY (doctor_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_appts_vaccine
    FOREIGN KEY (vaccine_id) REFERENCES vaccines(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  INDEX idx_appts_doctor_date (doctor_id, appointment_date)
) ENGINE=InnoDB;

-- 11. Notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(180) NOT NULL,
  body TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  read_at DATETIME NULL,
  CONSTRAINT fk_notifications_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_notif_user_time (user_id, created_at)
) ENGINE=InnoDB;
