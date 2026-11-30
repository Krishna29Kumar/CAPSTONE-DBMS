-- ============================================================================
-- Migration 003: Create Reporting Summary and Performance Cache Tables
-- Project: Village Health and Vaccination Tracker
-- ============================================================================

USE village_health;

-- Denormalized cache table for fast village coverage lookups in dashboards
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

-- 5NF join-dependency demonstration tables
CREATE TABLE IF NOT EXISTS norm_doctor_village (
  doctor_id INT,
  village_id INT,
  PRIMARY KEY (doctor_id, village_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS norm_village_vaccine (
  village_id INT,
  vaccine_id INT,
  PRIMARY KEY (village_id, vaccine_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS norm_doctor_vaccine (
  doctor_id INT,
  vaccine_id INT,
  PRIMARY KEY (doctor_id, vaccine_id)
) ENGINE=InnoDB;
