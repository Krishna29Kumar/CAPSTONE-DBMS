-- ============================================================================
-- Migration 007: Star Schema Data Warehouse and Analytics ETL
-- Project: Village Health and Vaccination Tracker
-- ============================================================================

USE village_health;

-- 1. Date Dimension
CREATE TABLE IF NOT EXISTS dim_date (
  date_key INT PRIMARY KEY,
  full_date DATE UNIQUE,
  year_num SMALLINT,
  month_num TINYINT,
  day_num TINYINT
) ENGINE=InnoDB;

-- 2. Village Geography Dimension
CREATE TABLE IF NOT EXISTS dim_village (
  village_key INT PRIMARY KEY,
  village_id INT,
  village_name VARCHAR(120),
  block_name VARCHAR(120),
  district_name VARCHAR(120)
) ENGINE=InnoDB;

-- 3. Vaccine Dimension
CREATE TABLE IF NOT EXISTS dim_vaccine (
  vaccine_key INT PRIMARY KEY,
  vaccine_id INT,
  vaccine_name VARCHAR(100)
) ENGINE=InnoDB;

-- 4. Age Group Dimension
CREATE TABLE IF NOT EXISTS dim_member_age_group (
  age_group_key INT PRIMARY KEY,
  age_group VARCHAR(30)
) ENGINE=InnoDB;

-- 5. Vaccination Fact Table (Central fact table in Star Schema)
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

-- 6. District Vaccination Data Mart Table
CREATE TABLE IF NOT EXISTS dm_vaccination_mart (
  district_id INT,
  district VARCHAR(120),
  members BIGINT,
  vaccinated BIGINT,
  coverage_pct DECIMAL(5,1)
) ENGINE=InnoDB;

DELIMITER $$

-- 7. Stored Procedure: ETL to load/refresh warehouse dimensions and facts
DROP PROCEDURE IF EXISTS sp_load_warehouse$$
CREATE PROCEDURE sp_load_warehouse()
BEGIN
  -- Populate Date dimension from dose records
  INSERT IGNORE INTO dim_date
  SELECT 
    CAST(DATE_FORMAT(date_given, '%Y%m%d') AS UNSIGNED),
    date_given,
    YEAR(date_given),
    MONTH(date_given),
    DAY(date_given)
  FROM dose_records;

  -- Populate Village dimension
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

  -- Populate Vaccine dimension
  INSERT INTO dim_vaccine
  SELECT id, id, name 
  FROM vaccines 
  ON DUPLICATE KEY UPDATE vaccine_name = VALUES(vaccine_name);

  -- Populate Age Group dimension
  INSERT INTO dim_member_age_group VALUES
    (1, '0-1'),
    (2, '2-5'),
    (3, '6-17'),
    (4, '18+') 
  ON DUPLICATE KEY UPDATE age_group = VALUES(age_group);

  -- Populate Fact Table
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

  -- Refresh District Summary Data Mart
  DELETE FROM dm_vaccination_mart;
  INSERT INTO dm_vaccination_mart 
  SELECT district_id, district, members, vaccinated, coverage_pct 
  FROM v_district_summary;
END$$

DELIMITER ;
