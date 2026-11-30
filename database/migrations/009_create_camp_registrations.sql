-- ============================================================================
-- Migration 009: Create Camp Registrations Table
-- Project: Village Health and Vaccination Tracker
-- ============================================================================

USE village_health;

CREATE TABLE IF NOT EXISTS camp_registrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  camp_id INT NOT NULL,
  member_id INT NULL,
  member_name VARCHAR(150) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  age INT NOT NULL,
  gender ENUM('female', 'male', 'other') NOT NULL,
  registered_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_camp_reg_camp
    FOREIGN KEY (camp_id) REFERENCES vaccination_camps(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_camp_reg_member
    FOREIGN KEY (member_id) REFERENCES members(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_camp_reg_user
    FOREIGN KEY (registered_by) REFERENCES users(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_camp_reg_camp (camp_id),
  INDEX idx_camp_reg_user (registered_by)
) ENGINE=InnoDB;
