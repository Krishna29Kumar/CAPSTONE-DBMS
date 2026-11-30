-- Normalization worksheet. All examples are isolated practice tables; real OLTP data is untouched.
USE village_health;
-- UNNORMALIZED: repeated vaccine columns cause insert/update/delete anomalies.
DROP TABLE IF EXISTS norm_unnormalized;
CREATE TABLE norm_unnormalized(member_id INT, member_name VARCHAR(80), vaccine1 VARCHAR(40), vaccine2 VARCHAR(40), village VARCHAR(80));
INSERT INTO norm_unnormalized VALUES(1,'Asha','BCG','OPV','Koranit');
-- 1NF: one value per cell, one dose per row.
DROP TABLE IF EXISTS norm_1nf;
CREATE TABLE norm_1nf(member_id INT, member_name VARCHAR(80), village VARCHAR(80), vaccine VARCHAR(40), PRIMARY KEY(member_id,vaccine));
INSERT INTO norm_1nf SELECT member_id,member_name,village,vaccine1 FROM norm_unnormalized;
INSERT INTO norm_1nf SELECT member_id,member_name,village,vaccine2 FROM norm_unnormalized;
-- 2NF: remove attributes depending on only part of composite key.
CREATE TABLE IF NOT EXISTS norm_member(member_id INT PRIMARY KEY, member_name VARCHAR(80), village VARCHAR(80));
CREATE TABLE IF NOT EXISTS norm_member_vaccine(member_id INT,vaccine VARCHAR(40),PRIMARY KEY(member_id,vaccine));
-- 3NF/BCNF: vaccine facts belong in vaccine table, so non-key facts depend on a key, whole key, and nothing but key.
CREATE TABLE IF NOT EXISTS norm_vaccine(vaccine VARCHAR(40) PRIMARY KEY, schedule_days INT NOT NULL);
-- Functional dependency: member_id -> member_name,village; vaccine -> schedule_days; (member_id,vaccine) -> dose_date.
-- Candidate key is member_id for member, vaccine for vaccine, and pair for administered dose.
-- Armstrong axioms: reflexivity X->Y if Y subset X; augmentation XZ->YZ; transitivity X->Y,Y->Z implies X->Z.
-- Closure example: for F={A->B,B->C,CD->E}, A+={A,B,C}; therefore A is not a key for ABCDE.
-- 4NF separates independent multivalued facts: member_languages and member_chronic_conditions in 01_schema_ddl.sql.
-- 5NF: a teaching join-dependency example, normalized into three pair relations.
CREATE TABLE IF NOT EXISTS norm_doctor_village(doctor_id INT,village_id INT,PRIMARY KEY(doctor_id,village_id));
CREATE TABLE IF NOT EXISTS norm_village_vaccine(village_id INT,vaccine_id INT,PRIMARY KEY(village_id,vaccine_id));
CREATE TABLE IF NOT EXISTS norm_doctor_vaccine(doctor_id INT,vaccine_id INT,PRIMARY KEY(doctor_id,vaccine_id));
-- Reconstruct only triples supported by all three pair relationships (join dependency).
SELECT dv.doctor_id,dv.village_id,vv.vaccine_id FROM norm_doctor_village dv JOIN norm_village_vaccine vv USING(village_id) JOIN norm_doctor_vaccine dx ON dx.doctor_id=dv.doctor_id AND dx.vaccine_id=vv.vaccine_id;
-- Deliberate denormalization: refreshed report cache to reduce repeated large aggregations.
CREATE TABLE IF NOT EXISTS village_coverage_summary(village_id INT PRIMARY KEY,total_members INT NOT NULL DEFAULT 0,vaccinated_members INT NOT NULL DEFAULT 0,coverage_pct DECIMAL(5,2) NOT NULL DEFAULT 0,refreshed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,FOREIGN KEY(village_id) REFERENCES villages(id) ON DELETE CASCADE);
INSERT INTO village_coverage_summary(village_id,total_members,vaccinated_members,coverage_pct)
SELECT v.id,COUNT(DISTINCT m.id),COUNT(DISTINCT CASE WHEN dr.status='given' THEN m.id END),COALESCE(100*COUNT(DISTINCT CASE WHEN dr.status='given' THEN m.id END)/NULLIF(COUNT(DISTINCT m.id),0),0)
FROM villages v LEFT JOIN households h ON h.village_id=v.id LEFT JOIN members m ON m.household_id=h.id LEFT JOIN dose_records dr ON dr.member_id=m.id GROUP BY v.id
ON DUPLICATE KEY UPDATE total_members=VALUES(total_members),vaccinated_members=VALUES(vaccinated_members),coverage_pct=VALUES(coverage_pct);
