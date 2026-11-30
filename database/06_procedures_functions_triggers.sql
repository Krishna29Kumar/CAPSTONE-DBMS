USE village_health;
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_record_dose$$
CREATE PROCEDURE sp_record_dose(IN p_member INT,IN p_vaccine INT,IN p_dose INT,IN p_date DATE,IN p_user INT,IN p_batch VARCHAR(60),OUT p_new_id BIGINT)
BEGIN
 -- Caller (Node API) owns the transaction so dose + trigger notification commit together.
 INSERT INTO dose_records(member_id,vaccine_id,dose_number,date_given,given_by,batch_no,status) VALUES(p_member,p_vaccine,p_dose,p_date,p_user,p_batch,'given');
 SET p_new_id=LAST_INSERT_ID();
END$$
DROP FUNCTION IF EXISTS calculate_age$$
CREATE FUNCTION calculate_age(p_dob DATE) RETURNS INT DETERMINISTIC RETURN TIMESTAMPDIFF(YEAR,p_dob,CURDATE())$$
DROP FUNCTION IF EXISTS next_due_date$$
CREATE FUNCTION next_due_date(p_member INT,p_vaccine INT) RETURNS DATE READS SQL DATA
BEGIN DECLARE d DATE; SELECT DATE_ADD(m.date_of_birth,INTERVAL (v.recommended_age_days+COALESCE(MAX(dr.dose_number),0)*v.gap_days) DAY) INTO d FROM members m JOIN vaccines v ON v.id=p_vaccine LEFT JOIN dose_records dr ON dr.member_id=m.id AND dr.vaccine_id=v.id WHERE m.id=p_member GROUP BY m.date_of_birth,v.recommended_age_days,v.gap_days; RETURN d; END$$
DROP FUNCTION IF EXISTS coverage_percent$$
CREATE FUNCTION coverage_percent(p_village INT) RETURNS DECIMAL(5,2) READS SQL DATA
BEGIN DECLARE p DECIMAL(5,2); SELECT ROUND(100*COUNT(DISTINCT CASE WHEN dr.status='given' THEN m.id END)/NULLIF(COUNT(DISTINCT m.id),0),2) INTO p FROM households h LEFT JOIN members m ON m.household_id=h.id LEFT JOIN dose_records dr ON dr.member_id=m.id WHERE h.village_id=p_village; RETURN COALESCE(p,0); END$$
DROP TRIGGER IF EXISTS bi_dose_validate$$
CREATE TRIGGER bi_dose_validate BEFORE INSERT ON dose_records FOR EACH ROW
BEGIN
 IF NEW.dose_number<1 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Dose number must be positive'; END IF;
 IF EXISTS(SELECT 1 FROM members m JOIN vaccines v ON v.id=NEW.vaccine_id WHERE m.id=NEW.member_id AND DATEDIFF(NEW.date_given,m.date_of_birth)<v.recommended_age_days) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Member is younger than the recommended vaccine age'; END IF;
 IF EXISTS(SELECT 1 FROM dose_records d WHERE d.member_id=NEW.member_id AND d.vaccine_id=NEW.vaccine_id AND d.dose_number=NEW.dose_number) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Duplicate dose'; END IF;
 IF NEW.dose_number>1 AND EXISTS(SELECT 1 FROM dose_records d JOIN vaccines v ON v.id=d.vaccine_id WHERE d.member_id=NEW.member_id AND d.vaccine_id=NEW.vaccine_id AND d.dose_number=NEW.dose_number-1 AND DATEDIFF(NEW.date_given,d.date_given)<v.gap_days) THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Minimum dose gap not met'; END IF;
END$$
DROP TRIGGER IF EXISTS ai_dose_notify$$
CREATE TRIGGER ai_dose_notify AFTER INSERT ON dose_records FOR EACH ROW
BEGIN
 INSERT INTO notifications(user_id,title,body) SELECT u.id,'Vaccination recorded','A dose was recorded for your family member.' FROM users u JOIN members m ON m.household_id=u.household_id WHERE m.id=NEW.member_id;
 INSERT INTO village_coverage_summary(village_id,total_members,vaccinated_members,coverage_pct)
 SELECT h.village_id,COUNT(DISTINCT m.id),COUNT(DISTINCT CASE WHEN dr.status='given' THEN m.id END),COALESCE(100*COUNT(DISTINCT CASE WHEN dr.status='given' THEN m.id END)/NULLIF(COUNT(DISTINCT m.id),0),0)
 FROM members m JOIN households h ON h.id=m.household_id LEFT JOIN dose_records dr ON dr.member_id=m.id WHERE h.village_id=(SELECT hh.village_id FROM members mm JOIN households hh ON hh.id=mm.household_id WHERE mm.id=NEW.member_id) GROUP BY h.village_id
 ON DUPLICATE KEY UPDATE total_members=VALUES(total_members),vaccinated_members=VALUES(vaccinated_members),coverage_pct=VALUES(coverage_pct);
END$$
DROP TRIGGER IF EXISTS bu_dose_audit$$
CREATE TRIGGER bu_dose_audit BEFORE UPDATE ON dose_records FOR EACH ROW INSERT INTO audit_log(table_name,row_id,action_name,old_values,new_values) VALUES('dose_records',OLD.id,'UPDATE',JSON_OBJECT('member_id',OLD.member_id,'vaccine_id',OLD.vaccine_id,'dose_number',OLD.dose_number,'date_given',OLD.date_given),JSON_OBJECT('member_id',NEW.member_id,'vaccine_id',NEW.vaccine_id,'dose_number',NEW.dose_number,'date_given',NEW.date_given))$$
DROP TRIGGER IF EXISTS bd_dose_audit$$
CREATE TRIGGER bd_dose_audit BEFORE DELETE ON dose_records FOR EACH ROW INSERT INTO audit_log(table_name,row_id,action_name,old_values) VALUES('dose_records',OLD.id,'DELETE',JSON_OBJECT('member_id',OLD.member_id,'vaccine_id',OLD.vaccine_id,'dose_number',OLD.dose_number,'date_given',OLD.date_given))$$
DROP EVENT IF EXISTS ev_nightly_refresh$$
CREATE EVENT ev_nightly_refresh ON SCHEDULE EVERY 1 DAY STARTS (CURRENT_DATE + INTERVAL 1 DAY) DO INSERT INTO village_coverage_summary(village_id,total_members,vaccinated_members,coverage_pct) SELECT v.id,COUNT(DISTINCT m.id),COUNT(DISTINCT CASE WHEN dr.status='given' THEN m.id END),COALESCE(100*COUNT(DISTINCT CASE WHEN dr.status='given' THEN m.id END)/NULLIF(COUNT(DISTINCT m.id),0),0) FROM villages v LEFT JOIN households h ON h.village_id=v.id LEFT JOIN members m ON m.household_id=h.id LEFT JOIN dose_records dr ON dr.member_id=m.id GROUP BY v.id ON DUPLICATE KEY UPDATE total_members=VALUES(total_members),vaccinated_members=VALUES(vaccinated_members),coverage_pct=VALUES(coverage_pct)$$
DELIMITER ;
-- Oracle PL/SQL syntax is not used: MySQL stored programs, handlers, cursors, triggers and events provide equivalents.
-- Enable the MySQL event scheduler in server config to run scheduled events.
