-- ============================================================================
-- Migration 002: Create EER Subtype and Multivalued Tables
-- Project: Village Health and Vaccination Tracker
-- ============================================================================

USE village_health;

-- EER Subtype Specialization: Sharing users.id as PK (1:1 Supertype/Subtype)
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

-- Multivalued Attributes: Languages spoken by a member
CREATE TABLE IF NOT EXISTS member_languages (
  member_id INT NOT NULL,
  language_name VARCHAR(50) NOT NULL,
  PRIMARY KEY (member_id, language_name),
  CONSTRAINT fk_member_lang
    FOREIGN KEY (member_id) REFERENCES members(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Complex/Composite Profile: JSON medical attributes
CREATE TABLE IF NOT EXISTS member_medical_profiles (
  member_id INT PRIMARY KEY,
  medical_profile JSON NOT NULL,
  CONSTRAINT fk_member_med_profile
    FOREIGN KEY (member_id) REFERENCES members(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Multivalued Attributes: Chronic health conditions
CREATE TABLE IF NOT EXISTS member_chronic_conditions (
  member_id INT NOT NULL,
  condition_name VARCHAR(100) NOT NULL,
  PRIMARY KEY (member_id, condition_name),
  CONSTRAINT fk_member_chronic
    FOREIGN KEY (member_id) REFERENCES members(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- M:N Relationship: Doctor assignments to villages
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

-- System Audit Log (Data modifications tracking)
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

-- Authentication & Security Audit: Login attempts
CREATE TABLE IF NOT EXISTS login_attempts (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  succeeded BOOLEAN NOT NULL,
  attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_login_email_time (email, attempted_at)
) ENGINE=InnoDB;
