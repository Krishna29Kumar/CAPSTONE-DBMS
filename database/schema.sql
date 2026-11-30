-- ============================================================================
-- Complete Master Schema: Village Health and Vaccination Tracker
-- Target Database Server: MySQL 8.4+ on macOS ARM64 (Local: 127.0.0.1:3306)
-- Encoding: UTF-8 (utf8mb4) | Engine: InnoDB
-- Compatible with MySQL Workbench 8.0+
-- ============================================================================

-- Step 1: Ensure dedicated database exists and use it
CREATE DATABASE IF NOT EXISTS village_health
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE village_health;

-- Step 2: Core Relational Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS districts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(20) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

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

-- Step 3: EER Subtypes, Multivalued & Tracking Tables
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS doctors (
  user_id INT PRIMARY KEY,
  license_no VARCHAR(40) UNIQUE,
  CONSTRAINT fk_doctors_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS managers (
  user_id INT PRIMARY KEY,
  CONSTRAINT fk_managers_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS dm_officers (
  user_id INT PRIMARY KEY,
  CONSTRAINT fk_dm_officers_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS citizens (
  user_id INT PRIMARY KEY,
  CONSTRAINT fk_citizens_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS member_languages (
  member_id INT NOT NULL,
  language_name VARCHAR(50) NOT NULL,
  PRIMARY KEY (member_id, language_name),
  CONSTRAINT fk_member_lang
    FOREIGN KEY (member_id) REFERENCES members(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS member_medical_profiles (
  member_id INT PRIMARY KEY,
  medical_profile JSON NOT NULL,
  CONSTRAINT fk_member_med_profile
    FOREIGN KEY (member_id) REFERENCES members(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS member_chronic_conditions (
  member_id INT NOT NULL,
  condition_name VARCHAR(100) NOT NULL,
  PRIMARY KEY (member_id, condition_name),
  CONSTRAINT fk_member_chronic
    FOREIGN KEY (member_id) REFERENCES members(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS doctor_villages (
  doctor_id INT NOT NULL,
  village_id INT NOT NULL,
  PRIMARY KEY (doctor_id, village_id),
  CONSTRAINT fk_doc_vil_doctor
    FOREIGN KEY (doctor_id) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_doc_vil_village
    FOREIGN KEY (village_id) REFERENCES villages(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_log (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  table_name VARCHAR(64) NOT NULL,
  row_id BIGINT NOT NULL,
  action_name ENUM('UPDATE', 'DELETE') NOT NULL,
  old_values JSON,
  new_values JSON,
  actor_user_id INT NULL,
  changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_table_row (table_name, row_id),
  CONSTRAINT fk_audit_actor
    FOREIGN KEY (actor_user_id) REFERENCES users(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS login_attempts (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  succeeded BOOLEAN NOT NULL,
  attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_login_email_time (email, attempted_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS village_coverage_summary (
  village_id INT PRIMARY KEY,
  total_members INT NOT NULL DEFAULT 0,
  vaccinated_members INT NOT NULL DEFAULT 0,
  coverage_pct DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  refreshed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_coverage_village
    FOREIGN KEY (village_id) REFERENCES villages(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Step 4: Analytical Views
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_village_coverage AS
SELECT 
  d.id AS district_id,
  d.name AS district,
  b.id AS block_id,
  b.name AS block,
  v.id AS village_id,
  v.name AS village,
  COUNT(DISTINCT m.id) AS total_members,
  COUNT(DISTINCT CASE WHEN dr.status = 'given' THEN m.id END) AS vaccinated_members,
  ROUND(100.0 * COUNT(DISTINCT CASE WHEN dr.status = 'given' THEN m.id END) / NULLIF(COUNT(DISTINCT m.id), 0), 1) AS coverage_pct
FROM districts d
JOIN blocks b ON b.district_id = d.id
JOIN villages v ON v.block_id = b.id
LEFT JOIN households h ON h.village_id = v.id
LEFT JOIN members m ON m.household_id = h.id
LEFT JOIN dose_records dr ON dr.member_id = m.id
GROUP BY d.id, b.id, v.id;

CREATE OR REPLACE VIEW vw_overdue_members AS
SELECT 
  m.id AS member_id,
  CONCAT(m.first_name, ' ', m.last_name) AS member_name,
  m.date_of_birth,
  v.name AS village,
  x.name AS vaccine,
  x.dose_number,
  DATE_ADD(m.date_of_birth, INTERVAL (x.age_days + x.prior_doses * x.gap_days) DAY) AS due_date
FROM members m
JOIN households h ON h.id = m.household_id
JOIN villages v ON v.id = h.village_id
JOIN (
  SELECT 
    va.id AS vaccine_id,
    va.name,
    va.recommended_age_days AS age_days,
    va.total_doses,
    va.gap_days,
    n.dose_number,
    (n.dose_number - 1) AS prior_doses
  FROM vaccines va
  JOIN (
    SELECT 1 AS dose_number UNION ALL
    SELECT 2 UNION ALL
    SELECT 3 UNION ALL
    SELECT 4
  ) n ON n.dose_number <= va.total_doses
) x ON 1=1
LEFT JOIN dose_records dr ON dr.member_id = m.id 
  AND dr.vaccine_id = x.vaccine_id 
  AND dr.dose_number = x.dose_number
WHERE DATE_ADD(m.date_of_birth, INTERVAL (x.age_days + x.prior_doses * x.gap_days) DAY) < CURDATE()
  AND dr.id IS NULL;

CREATE OR REPLACE VIEW v_citizen_family_status AS
SELECT 
  u.id AS user_id,
  m.id AS member_id,
  m.first_name,
  m.last_name,
  COUNT(dr.id) AS doses
FROM users u
JOIN members m ON m.household_id = u.household_id
LEFT JOIN dose_records dr ON dr.member_id = m.id
GROUP BY u.id, m.id;

CREATE OR REPLACE VIEW v_doctor_due_list AS
SELECT * FROM vw_overdue_members;

CREATE OR REPLACE VIEW v_block_coverage AS
SELECT 
  block_id,
  block,
  SUM(total_members) AS members,
  SUM(vaccinated_members) AS vaccinated,
  ROUND(100.0 * SUM(vaccinated_members) / NULLIF(SUM(total_members), 0), 1) AS coverage_pct
FROM vw_village_coverage
GROUP BY block_id, block;

CREATE OR REPLACE VIEW v_district_summary AS
SELECT 
  district_id,
  district,
  SUM(total_members) AS members,
  SUM(vaccinated_members) AS vaccinated,
  ROUND(100.0 * SUM(vaccinated_members) / NULLIF(SUM(total_members), 0), 1) AS coverage_pct
FROM vw_village_coverage
GROUP BY district_id, district;

CREATE OR REPLACE VIEW vw_district_summary AS
SELECT * FROM v_district_summary;

-- Step 5: Data Warehouse Star Schema & Aggregates
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS dim_date (
  date_key INT PRIMARY KEY,
  full_date DATE UNIQUE,
  year_num SMALLINT,
  month_num TINYINT,
  day_num TINYINT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS dim_village (
  village_key INT PRIMARY KEY,
  village_id INT,
  village_name VARCHAR(120),
  block_name VARCHAR(120),
  district_name VARCHAR(120)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS dim_vaccine (
  vaccine_key INT PRIMARY KEY,
  vaccine_id INT,
  vaccine_name VARCHAR(100)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS dim_member_age_group (
  age_group_key INT PRIMARY KEY,
  age_group VARCHAR(30)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS fact_vaccination (
  date_key INT,
  village_key INT,
  vaccine_key INT,
  age_group_key INT,
  dose_count INT NOT NULL,
  PRIMARY KEY (date_key, village_key, vaccine_key, age_group_key),
  INDEX idx_fact_village (village_key),
  INDEX idx_fact_vaccine (vaccine_key),
  INDEX idx_fact_date (date_key)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS dm_vaccination_mart (
  district_id INT,
  district VARCHAR(120),
  members BIGINT,
  vaccinated BIGINT,
  coverage_pct DECIMAL(5,1)
) ENGINE=InnoDB;

-- Step 6: Stored Programs & Triggers
-- ----------------------------------------------------------------------------
DELIMITER $$

DROP PROCEDURE IF EXISTS sp_record_dose$$
CREATE PROCEDURE sp_record_dose(
  IN p_member INT,
  IN p_vaccine INT,
  IN p_dose INT,
  IN p_date DATE,
  IN p_user INT,
  IN p_batch VARCHAR(60),
  OUT p_new_id BIGINT
)
BEGIN
  INSERT INTO dose_records(
    member_id, vaccine_id, dose_number, date_given, given_by, batch_no, status
  ) VALUES (
    p_member, p_vaccine, p_dose, p_date, p_user, p_batch, 'given'
  );
  SET p_new_id = LAST_INSERT_ID();
END$$

DROP FUNCTION IF EXISTS calculate_age$$
CREATE FUNCTION calculate_age(p_dob DATE) 
RETURNS INT 
DETERMINISTIC 
NO SQL
BEGIN
  RETURN TIMESTAMPDIFF(YEAR, p_dob, CURDATE());
END$$

DROP FUNCTION IF EXISTS next_due_date$$
CREATE FUNCTION next_due_date(p_member INT, p_vaccine INT) 
RETURNS DATE 
READS SQL DATA
BEGIN 
  DECLARE d DATE; 
  SELECT DATE_ADD(m.date_of_birth, INTERVAL (v.recommended_age_days + COALESCE(MAX(dr.dose_number), 0) * v.gap_days) DAY) 
  INTO d 
  FROM members m 
  JOIN vaccines v ON v.id = p_vaccine 
  LEFT JOIN dose_records dr ON dr.member_id = m.id AND dr.vaccine_id = v.id 
  WHERE m.id = p_member 
  GROUP BY m.date_of_birth, v.recommended_age_days, v.gap_days; 
  RETURN d; 
END$$

DROP FUNCTION IF EXISTS coverage_percent$$
CREATE FUNCTION coverage_percent(p_village INT) 
RETURNS DECIMAL(5,2) 
READS SQL DATA
BEGIN 
  DECLARE p DECIMAL(5,2); 
  SELECT ROUND(100.0 * COUNT(DISTINCT CASE WHEN dr.status = 'given' THEN m.id END) / NULLIF(COUNT(DISTINCT m.id), 0), 2) 
  INTO p 
  FROM households h 
  LEFT JOIN members m ON m.household_id = h.id 
  LEFT JOIN dose_records dr ON dr.member_id = m.id 
  WHERE h.village_id = p_village; 
  RETURN COALESCE(p, 0.00); 
END$$

DROP TRIGGER IF EXISTS bi_dose_validate$$
CREATE TRIGGER bi_dose_validate 
BEFORE INSERT ON dose_records 
FOR EACH ROW
BEGIN
  IF NEW.dose_number < 1 THEN 
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Dose number must be positive'; 
  END IF;
  
  IF EXISTS(
    SELECT 1 FROM members m 
    JOIN vaccines v ON v.id = NEW.vaccine_id 
    WHERE m.id = NEW.member_id 
      AND DATEDIFF(NEW.date_given, m.date_of_birth) < v.recommended_age_days
  ) THEN 
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Member is younger than the recommended vaccine age'; 
  END IF;
  
  IF EXISTS(
    SELECT 1 FROM dose_records d 
    WHERE d.member_id = NEW.member_id 
      AND d.vaccine_id = NEW.vaccine_id 
      AND d.dose_number = NEW.dose_number
  ) THEN 
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Duplicate dose already recorded'; 
  END IF;
  
  IF NEW.dose_number > 1 AND EXISTS(
    SELECT 1 FROM dose_records d 
    JOIN vaccines v ON v.id = d.vaccine_id 
    WHERE d.member_id = NEW.member_id 
      AND d.vaccine_id = NEW.vaccine_id 
      AND d.dose_number = NEW.dose_number - 1 
      AND DATEDIFF(NEW.date_given, d.date_given) < v.gap_days
  ) THEN 
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Minimum gap required between doses not met'; 
  END IF;
END$$

DROP TRIGGER IF EXISTS ai_dose_notify$$
CREATE TRIGGER ai_dose_notify 
AFTER INSERT ON dose_records 
FOR EACH ROW
BEGIN
  INSERT INTO notifications(user_id, title, body) 
  SELECT u.id, 'Vaccination recorded', 'A vaccination dose was recorded for your family member.' 
  FROM users u 
  JOIN members m ON m.household_id = u.household_id 
  WHERE m.id = NEW.member_id;

  INSERT INTO village_coverage_summary(village_id, total_members, vaccinated_members, coverage_pct)
  SELECT 
    h.village_id,
    COUNT(DISTINCT m.id),
    COUNT(DISTINCT CASE WHEN dr.status = 'given' THEN m.id END),
    COALESCE(100.0 * COUNT(DISTINCT CASE WHEN dr.status = 'given' THEN m.id END) / NULLIF(COUNT(DISTINCT m.id), 0), 0)
  FROM members m 
  JOIN households h ON h.id = m.household_id 
  LEFT JOIN dose_records dr ON dr.member_id = m.id 
  WHERE h.village_id = (
    SELECT hh.village_id 
    FROM members mm 
    JOIN households hh ON hh.id = mm.household_id 
    WHERE mm.id = NEW.member_id
  )
  GROUP BY h.village_id
  ON DUPLICATE KEY UPDATE 
    total_members = VALUES(total_members),
    vaccinated_members = VALUES(vaccinated_members),
    coverage_pct = VALUES(coverage_pct);
END$$

DROP TRIGGER IF EXISTS bu_dose_audit$$
CREATE TRIGGER bu_dose_audit 
BEFORE UPDATE ON dose_records 
FOR EACH ROW 
BEGIN
  INSERT INTO audit_log(table_name, row_id, action_name, old_values, new_values) 
  VALUES (
    'dose_records',
    OLD.id,
    'UPDATE',
    JSON_OBJECT('member_id', OLD.member_id, 'vaccine_id', OLD.vaccine_id, 'dose_number', OLD.dose_number, 'date_given', OLD.date_given),
    JSON_OBJECT('member_id', NEW.member_id, 'vaccine_id', NEW.vaccine_id, 'dose_number', NEW.dose_number, 'date_given', NEW.date_given)
  );
END$$

DROP TRIGGER IF EXISTS bd_dose_audit$$
CREATE TRIGGER bd_dose_audit 
BEFORE DELETE ON dose_records 
FOR EACH ROW 
BEGIN
  INSERT INTO audit_log(table_name, row_id, action_name, old_values) 
  VALUES (
    'dose_records',
    OLD.id,
    'DELETE',
    JSON_OBJECT('member_id', OLD.member_id, 'vaccine_id', OLD.vaccine_id, 'dose_number', OLD.dose_number, 'date_given', OLD.date_given)
  );
END$$

DROP PROCEDURE IF EXISTS sp_load_warehouse$$
CREATE PROCEDURE sp_load_warehouse()
BEGIN
  INSERT IGNORE INTO dim_date
  SELECT 
    CAST(DATE_FORMAT(date_given, '%Y%m%d') AS UNSIGNED),
    date_given,
    YEAR(date_given),
    MONTH(date_given),
    DAY(date_given)
  FROM dose_records;

  INSERT INTO dim_village
  SELECT 
    v.id,
    v.id,
    v.name,
    b.name,
    d.name
  FROM villages v 
  JOIN blocks b ON b.id = v.block_id 
  JOIN districts d ON d.id = b.district_id 
  ON DUPLICATE KEY UPDATE 
    village_name = VALUES(village_name),
    block_name = VALUES(block_name),
    district_name = VALUES(district_name);

  INSERT INTO dim_vaccine
  SELECT id, id, name 
  FROM vaccines 
  ON DUPLICATE KEY UPDATE vaccine_name = VALUES(vaccine_name);

  INSERT INTO dim_member_age_group VALUES
    (1, '0-1'),
    (2, '2-5'),
    (3, '6-17'),
    (4, '18+') 
  ON DUPLICATE KEY UPDATE age_group = VALUES(age_group);

  INSERT INTO fact_vaccination (date_key, village_key, vaccine_key, age_group_key, dose_count)
  SELECT 
    CAST(DATE_FORMAT(dr.date_given, '%Y%m%d') AS UNSIGNED) AS date_key,
    v.id AS village_key,
    va.id AS vaccine_key,
    CASE 
      WHEN TIMESTAMPDIFF(YEAR, m.date_of_birth, dr.date_given) < 2 THEN 1 
      WHEN TIMESTAMPDIFF(YEAR, m.date_of_birth, dr.date_given) < 6 THEN 2 
      WHEN TIMESTAMPDIFF(YEAR, m.date_of_birth, dr.date_given) < 18 THEN 3 
      ELSE 4 
    END AS age_group_key,
    COUNT(*) AS dose_count
  FROM dose_records dr 
  JOIN members m ON m.id = dr.member_id 
  JOIN households h ON h.id = m.household_id 
  JOIN villages v ON v.id = h.village_id 
  JOIN vaccines va ON va.id = dr.vaccine_id 
  GROUP BY date_key, v.id, va.id, age_group_key
  ON DUPLICATE KEY UPDATE dose_count = VALUES(dose_count);

  DELETE FROM dm_vaccination_mart;
  INSERT INTO dm_vaccination_mart 
  SELECT district_id, district, members, vaccinated, coverage_pct 
  FROM v_district_summary;
END$$

DELIMITER ;

-- Step 7: Roles & Privileges
-- ----------------------------------------------------------------------------
CREATE ROLE IF NOT EXISTS 
  app_citizen,
  app_doctor,
  app_manager,
  app_dm,
  app_readonly_analyst;

GRANT SELECT ON village_health.v_citizen_family_status TO app_citizen;
GRANT SELECT ON village_health.v_doctor_due_list TO app_doctor;
GRANT SELECT, INSERT, UPDATE ON village_health.dose_records TO app_doctor;
GRANT EXECUTE ON PROCEDURE village_health.sp_record_dose TO app_doctor;
GRANT SELECT ON village_health.v_block_coverage TO app_manager;
GRANT SELECT ON village_health.vw_village_coverage TO app_manager;
GRANT SELECT ON village_health.v_district_summary TO app_dm;
GRANT SELECT ON village_health.vw_village_coverage TO app_dm;
GRANT SELECT ON village_health.dm_vaccination_mart TO app_dm;
GRANT SELECT ON village_health.village_coverage_summary TO app_readonly_analyst;
GRANT SELECT ON village_health.fact_vaccination TO app_readonly_analyst;
GRANT SELECT ON village_health.dim_date TO app_readonly_analyst;
GRANT SELECT ON village_health.dim_village TO app_readonly_analyst;
GRANT SELECT ON village_health.dim_vaccine TO app_readonly_analyst;
GRANT SELECT ON village_health.dim_member_age_group TO app_readonly_analyst;
