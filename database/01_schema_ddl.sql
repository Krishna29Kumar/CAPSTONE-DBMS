-- Village Health Tracker: additive MySQL 8 / InnoDB schema notes and safe DDL practice.
-- Run after database/01_create_database.sql, which creates the project's real core tables.
USE village_health;
-- EER specialization uses users.role plus scope columns in the existing app schema.
-- These subtype tables share users.id (shared PK = supertype/subtype identity).
CREATE TABLE IF NOT EXISTS doctors (user_id INT PRIMARY KEY, license_no VARCHAR(40) UNIQUE, FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS managers (user_id INT PRIMARY KEY, FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS dm_officers (user_id INT PRIMARY KEY, FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS citizens (user_id INT PRIMARY KEY, FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS member_languages (member_id INT NOT NULL, language_name VARCHAR(50) NOT NULL, PRIMARY KEY(member_id,language_name), FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS member_medical_profiles (member_id INT PRIMARY KEY, medical_profile JSON NOT NULL, FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS member_chronic_conditions (member_id INT NOT NULL, condition_name VARCHAR(100) NOT NULL, PRIMARY KEY(member_id,condition_name), FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS doctor_villages (doctor_id INT NOT NULL, village_id INT NOT NULL, PRIMARY KEY(doctor_id,village_id), FOREIGN KEY(doctor_id) REFERENCES users(id) ON DELETE CASCADE, FOREIGN KEY(village_id) REFERENCES villages(id) ON DELETE CASCADE) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS audit_log (id BIGINT AUTO_INCREMENT PRIMARY KEY, table_name VARCHAR(64) NOT NULL, row_id BIGINT NOT NULL, action_name ENUM('UPDATE','DELETE') NOT NULL, old_values JSON, new_values JSON, actor_user_id INT NULL, changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX(table_name,row_id), FOREIGN KEY(actor_user_id) REFERENCES users(id) ON DELETE SET NULL) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS login_attempts (id BIGINT AUTO_INCREMENT PRIMARY KEY, email VARCHAR(190) NOT NULL, succeeded BOOLEAN NOT NULL, attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX(email,attempted_at)) ENGINE=InnoDB;
-- JSON medical_profile is an object-like attribute; JSON is validated by MySQL.
-- Candidate keys are UNIQUE constraints; a composite key has multiple columns.
-- dose_records has a UNIQUE(member_id,vaccine_id,dose_number): this candidate key prevents duplicate doses.
-- Super key = any superset of a candidate key. PK gives entity integrity; FKs give referential integrity.
-- One-to-one: users -> subtype by shared PK. One-to-many: district -> blocks -> villages -> households -> members.
-- Many-to-many: member <-> vaccine through dose_records; doctor <-> village through doctor_villages.
-- dose_records is a weak-entity-like dependent record: its business identity depends on member + vaccine + dose.
-- Attributes: name is simple; a person's name can be treated as composite; languages are multivalued in member_languages;
-- age is derived from date_of_birth. CHECK/ENUM/NOT NULL/DEFAULT constraints live in core table definitions.
-- Tree/hierarchical traversal (MySQL 8 recursive CTE):
WITH RECURSIVE village_tree AS (
 SELECT d.id district_id,d.name district_name,b.id block_id,b.name block_name,v.id village_id,v.name village_name,0 depth
 FROM districts d JOIN blocks b ON b.district_id=d.id JOIN villages v ON v.block_id=b.id
 UNION ALL
 SELECT t.district_id,t.district_name,t.block_id,t.block_name,v.id,v.name,t.depth+1
 FROM village_tree t JOIN households h ON h.village_id=t.village_id JOIN members m ON m.household_id=h.id
 JOIN villages v ON v.id=t.village_id WHERE t.depth=0
) SELECT * FROM village_tree;
-- SAFE PRACTICE ONLY: scratch table proves CREATE / ALTER / index / constraint / DROP / TRUNCATE.
DROP TABLE IF EXISTS ddl_practice;
CREATE TABLE ddl_practice(id INT PRIMARY KEY, label VARCHAR(30) NOT NULL) ENGINE=InnoDB;
ALTER TABLE ddl_practice ADD COLUMN note VARCHAR(80) DEFAULT 'practice';
ALTER TABLE ddl_practice ADD CONSTRAINT uq_ddl_practice_label UNIQUE(label);
CREATE INDEX ix_ddl_practice_note ON ddl_practice(note);
INSERT INTO ddl_practice(id,label) VALUES(1,'example');
TRUNCATE TABLE ddl_practice;
DROP TABLE ddl_practice;
