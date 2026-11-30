-- Run as an administrator; CREATE USER/roles are environment-specific. Change passwords before use.
CREATE ROLE IF NOT EXISTS app_citizen,app_doctor,app_manager,app_dm,app_readonly_analyst;
GRANT SELECT ON village_health.v_citizen_family_status TO app_citizen;
GRANT SELECT ON village_health.v_doctor_due_list TO app_doctor;
GRANT SELECT ON village_health.v_block_coverage TO app_manager;
GRANT SELECT ON village_health.v_district_summary TO app_dm;
GRANT SELECT ON village_health.village_coverage_summary TO app_readonly_analyst;
-- Grant only needed procedure execution and narrowly scoped table access to a local app account.
-- CREATE USER 'village_app'@'localhost' IDENTIFIED BY 'replace-with-long-random-password';
-- GRANT SELECT,INSERT,UPDATE ON village_health.dose_records TO app_doctor;
-- GRANT EXECUTE ON PROCEDURE village_health.sp_record_dose TO app_doctor;
-- GRANT app_doctor TO 'village_app'@'localhost'; SET DEFAULT ROLE app_doctor TO 'village_app'@'localhost'; SHOW GRANTS FOR 'village_app'@'localhost';
-- REVOKE SELECT ON village_health.dose_records FROM app_doctor;
-- Scope views should be exposed through app queries that bind the logged-in user's scope; a plain SQL view is not per-session RLS.
-- App passwords use bcrypt (backend); AES_ENCRYPT/AES_DECRYPT can encrypt sensitive values with externally managed keys.
SELECT AES_DECRYPT(AES_ENCRYPT('example-id','demo-key'),'demo-key') AS encryption_demo;
-- Use TLS for client/server traffic and disk/volume encryption for data at rest; manage keys outside source control.
-- Login attempts table is defined in 01_schema_ddl.sql. Parameterization is required for every user value.
-- Vulnerable (never do): SET @sql=CONCAT('SELECT * FROM users WHERE email=''',@email,'''');
-- Safe: SELECT id FROM users WHERE email=?; (mysql2 execute(sql,[email]))
-- Backup/restore: mysqldump -u root -p village_health > backup.sql ; mysql -u root -p village_health < backup.sql
