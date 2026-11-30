USE village_health;
-- DML examples use a rollback so practice does not change the real records.
START TRANSACTION;
INSERT INTO login_attempts(email,succeeded) VALUES('practice@example.invalid',0) ON DUPLICATE KEY UPDATE succeeded=VALUES(succeeded);
UPDATE login_attempts SET succeeded=1 WHERE email='practice@example.invalid';
DELETE FROM login_attempts WHERE email='practice@example.invalid';
ROLLBACK;
-- INNER / LEFT / RIGHT JOIN
SELECT m.id,h.household_code FROM members m INNER JOIN households h ON h.id=m.household_id LIMIT 10;
SELECT m.id,dr.id dose_id FROM members m LEFT JOIN dose_records dr ON dr.member_id=m.id LIMIT 10;
SELECT m.id FROM members m RIGHT JOIN households h ON h.id=m.household_id LIMIT 10;
-- FULL OUTER JOIN emulation: union left-only and right-only rows.
SELECT m.id member_id,h.id household_id FROM members m LEFT JOIN households h ON h.id=m.household_id UNION SELECT m.id,h.id FROM households h LEFT JOIN members m ON m.household_id=h.id;
SELECT m.id,v.id vaccine_id FROM members m CROSS JOIN vaccines v LIMIT 10;
SELECT a.id,b.id,a.household_id FROM members a JOIN members b ON a.household_id=b.household_id AND a.id<b.id LIMIT 10;
SELECT role,email FROM users WHERE role='doctor' UNION SELECT role,email FROM users WHERE role='manager';
SELECT role,email FROM users WHERE role='doctor' UNION ALL SELECT role,email FROM users WHERE role='doctor';
-- MySQL 8.0.31+: INTERSECT and EXCEPT; on older builds use EXISTS / NOT EXISTS equivalents.
SELECT member_id FROM dose_records INTERSECT SELECT id FROM members;
SELECT id FROM members EXCEPT SELECT member_id FROM dose_records;
SELECT v.id,v.name,COUNT(DISTINCT m.id) members,COUNT(DISTINCT CASE WHEN dr.status='given' THEN m.id END) with_dose FROM villages v LEFT JOIN households h ON h.village_id=v.id LEFT JOIN members m ON m.household_id=h.id LEFT JOIN dose_records dr ON dr.member_id=m.id GROUP BY v.id,v.name HAVING COUNT(DISTINCT m.id)>0;
SELECT id,ROW_NUMBER() OVER(ORDER BY date_of_birth) row_num,RANK() OVER(ORDER BY date_of_birth) age_rank FROM members;
SELECT member_id,date_given,SUM(1) OVER(PARTITION BY member_id ORDER BY date_given) running_doses FROM dose_records;
WITH zero_dose AS (SELECT m.id FROM members m WHERE NOT EXISTS(SELECT 1 FROM dose_records d WHERE d.member_id=m.id AND d.status='given')) SELECT * FROM zero_dose;
SELECT h.id FROM households h WHERE NOT EXISTS(SELECT 1 FROM members m JOIN dose_records d ON d.member_id=m.id AND d.status='given' WHERE m.household_id=h.id);
SELECT (SELECT COUNT(*) FROM members) AS member_total;
SELECT v.id,(SELECT COUNT(*) FROM households h WHERE h.village_id=v.id) households FROM villages v;
SELECT q.village_id,q.member_total FROM (SELECT h.village_id,COUNT(*) member_total FROM members m JOIN households h ON h.id=m.household_id GROUP BY h.village_id) q;
-- Portal views: scope must be applied by authenticated app identity.
CREATE OR REPLACE VIEW v_citizen_family_status AS SELECT u.id user_id,m.id member_id,m.first_name,m.last_name,COUNT(dr.id) doses FROM users u JOIN members m ON m.household_id=u.household_id LEFT JOIN dose_records dr ON dr.member_id=m.id GROUP BY u.id,m.id;
CREATE OR REPLACE VIEW v_doctor_due_list AS SELECT * FROM vw_overdue_members;
CREATE OR REPLACE VIEW v_block_coverage AS SELECT block_id,block,SUM(total_members) members,SUM(vaccinated_members) vaccinated FROM vw_village_coverage GROUP BY block_id,block;
CREATE OR REPLACE VIEW v_district_summary AS SELECT district_id,district,SUM(total_members) members,SUM(vaccinated_members) vaccinated FROM vw_village_coverage GROUP BY district_id,district;
CREATE OR REPLACE VIEW vw_district_summary AS SELECT * FROM v_district_summary;
CREATE OR REPLACE ALGORITHM=MERGE VIEW v_practice_scheduled_camps AS SELECT id,village_id,camp_date,title,status FROM vaccination_camps WHERE status='scheduled' WITH CASCADED CHECK OPTION;
-- Views hide storage details and provide data independence for a stable app query.
