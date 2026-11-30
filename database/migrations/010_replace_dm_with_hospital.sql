-- ============================================================================
-- Migration 010: Replace District Officer with Hospital Authority
-- ============================================================================

CREATE TABLE IF NOT EXISTS hospitals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  name VARCHAR(200) NOT NULL,
  address VARCHAR(255) NOT NULL,
  phone VARCHAR(25) NOT NULL,
  license_no VARCHAR(100) NOT NULL UNIQUE,
  hospital_type ENUM('District Hospital', 'Sub-District Hospital', 'Community Health Center (CHC)', 'Primary Health Center (PHC)', 'Private Multispecialty') DEFAULT 'District Hospital',
  emergency_helpline VARCHAR(25) NULL,
  total_beds INT DEFAULT 150,
  available_beds INT DEFAULT 42,
  icu_beds INT DEFAULT 12,
  blood_bank TINYINT(1) DEFAULT 1,
  ambulance_service TINYINT(1) DEFAULT 1,
  village_id INT NULL,
  block_id INT NULL,
  district_id INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (village_id) REFERENCES villages(id) ON DELETE SET NULL,
  FOREIGN KEY (block_id) REFERENCES blocks(id) ON DELETE SET NULL,
  FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE SET NULL
);

-- Allow hospital role in users
ALTER TABLE users MODIFY COLUMN role ENUM('user', 'doctor', 'manager', 'hospital') NOT NULL;

-- Update user 11 to hospital
UPDATE users 
SET 
  name = 'Nandurbar District Civil Hospital',
  email = 'hospital@villagehealth.in',
  role = 'hospital',
  hospital_id = 1
WHERE id = 11 OR email = 'dm@villagehealth.in';

-- Drop obsolete dm_officers
DROP TABLE IF EXISTS dm_officers;
