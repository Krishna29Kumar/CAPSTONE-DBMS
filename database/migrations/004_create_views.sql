-- ============================================================================
-- Migration 004: Create System Views
-- Project: Village Health and Vaccination Tracker
-- ============================================================================

USE village_health;

-- 1. Village-level coverage overview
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

-- 2. Overdue members view (calculating recommended due dates)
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

-- 3. Citizen family status view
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

-- 4. Doctor due list alias view
CREATE OR REPLACE VIEW v_doctor_due_list AS
SELECT * FROM vw_overdue_members;

-- 5. Block-level aggregated coverage
CREATE OR REPLACE VIEW v_block_coverage AS
SELECT 
  block_id,
  block,
  SUM(total_members) AS members,
  SUM(vaccinated_members) AS vaccinated,
  ROUND(100.0 * SUM(vaccinated_members) / NULLIF(SUM(total_members), 0), 1) AS coverage_pct
FROM vw_village_coverage
GROUP BY block_id, block;

-- 6. District summary view
CREATE OR REPLACE VIEW v_district_summary AS
SELECT 
  district_id,
  district,
  SUM(total_members) AS members,
  SUM(vaccinated_members) AS vaccinated,
  ROUND(100.0 * SUM(vaccinated_members) / NULLIF(SUM(total_members), 0), 1) AS coverage_pct
FROM vw_village_coverage
GROUP BY district_id, district;

-- 7. District summary alias view for compatibility
CREATE OR REPLACE VIEW vw_district_summary AS
SELECT * FROM v_district_summary;

-- 8. Practice view for scheduled camps with check option
CREATE OR REPLACE ALGORITHM=MERGE VIEW v_practice_scheduled_camps AS
SELECT id, village_id, camp_date, title, status
FROM vaccination_camps
WHERE status = 'scheduled'
WITH CASCADED CHECK OPTION;
