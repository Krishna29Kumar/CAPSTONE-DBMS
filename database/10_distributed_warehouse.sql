USE village_health;
-- Single-machine simulation/documentation only. Partitioning a table with FKs is constrained by MySQL,
-- so do not partition the live dose_records table without redesigning its foreign keys.
-- Source -> replica: binlog events flow to replica for read scaling. Shard by district_id means routing each district
-- to a separate DB cluster. CAP: during a network partition, distributed nodes trade consistency vs availability.
-- BASE: basically available, soft state, eventual consistency. The current app is not distributed.
CREATE TABLE IF NOT EXISTS dim_date(date_key INT PRIMARY KEY,full_date DATE UNIQUE,year_num SMALLINT,month_num TINYINT,day_num TINYINT);
CREATE TABLE IF NOT EXISTS dim_village(village_key INT PRIMARY KEY,village_id INT,village_name VARCHAR(120),block_name VARCHAR(120),district_name VARCHAR(120));
CREATE TABLE IF NOT EXISTS dim_vaccine(vaccine_key INT PRIMARY KEY,vaccine_id INT,vaccine_name VARCHAR(100));
CREATE TABLE IF NOT EXISTS dim_member_age_group(age_group_key INT PRIMARY KEY,age_group VARCHAR(30));
CREATE TABLE IF NOT EXISTS fact_vaccination(date_key INT,village_key INT,vaccine_key INT,age_group_key INT,dose_count INT NOT NULL,PRIMARY KEY(date_key,village_key,vaccine_key,age_group_key));
CREATE TABLE IF NOT EXISTS dm_vaccination_mart AS SELECT * FROM vw_district_summary WHERE 1=0;
DELIMITER $$
DROP PROCEDURE IF EXISTS sp_load_warehouse$$
CREATE PROCEDURE sp_load_warehouse()
BEGIN
 INSERT IGNORE INTO dim_date SELECT CAST(DATE_FORMAT(date_given,'%Y%m%d') AS UNSIGNED),date_given,YEAR(date_given),MONTH(date_given),DAY(date_given) FROM dose_records;
 INSERT INTO dim_village SELECT v.id,v.id,v.name,b.name,d.name FROM villages v JOIN blocks b ON b.id=v.block_id JOIN districts d ON d.id=b.district_id ON DUPLICATE KEY UPDATE village_name=VALUES(village_name),block_name=VALUES(block_name),district_name=VALUES(district_name);
 INSERT INTO dim_vaccine SELECT id,id,name FROM vaccines ON DUPLICATE KEY UPDATE vaccine_name=VALUES(vaccine_name);
 INSERT INTO dim_member_age_group VALUES(1,'0-1'),(2,'2-5'),(3,'6-17'),(4,'18+') ON DUPLICATE KEY UPDATE age_group=VALUES(age_group);
 INSERT INTO fact_vaccination(date_key,village_key,vaccine_key,age_group_key,dose_count)
 SELECT CAST(DATE_FORMAT(dr.date_given,'%Y%m%d') AS UNSIGNED),v.id,va.id,CASE WHEN TIMESTAMPDIFF(YEAR,m.date_of_birth,dr.date_given)<2 THEN 1 WHEN TIMESTAMPDIFF(YEAR,m.date_of_birth,dr.date_given)<6 THEN 2 WHEN TIMESTAMPDIFF(YEAR,m.date_of_birth,dr.date_given)<18 THEN 3 ELSE 4 END,COUNT(*)
 FROM dose_records dr JOIN members m ON m.id=dr.member_id JOIN households h ON h.id=m.household_id JOIN villages v ON v.id=h.village_id JOIN vaccines va ON va.id=dr.vaccine_id GROUP BY date_key,v.id,va.id,age_group_key
 ON DUPLICATE KEY UPDATE dose_count=VALUES(dose_count);
 DELETE FROM dm_vaccination_mart;
 INSERT INTO dm_vaccination_mart SELECT * FROM v_district_summary;
END$$
DELIMITER ;
-- OLTP serves live transactions; OLAP aggregates warehouse facts. Snowflake location variant splits village into block/district dims.
-- Five OLAP patterns: ROLLUP, CUBE emulation, slice, dice, drill-down.
SELECT district_name,block_name,village_name,SUM(dose_count) doses FROM fact_vaccination f JOIN dim_village v ON v.village_key=f.village_key GROUP BY district_name,block_name,village_name WITH ROLLUP;
SELECT vaccine_key,SUM(dose_count) FROM fact_vaccination GROUP BY vaccine_key UNION ALL SELECT NULL,SUM(dose_count) FROM fact_vaccination;
SELECT * FROM fact_vaccination f JOIN dim_date d USING(date_key) WHERE year_num=YEAR(CURDATE());
SELECT * FROM fact_vaccination f JOIN dim_vaccine v USING(vaccine_key) JOIN dim_member_age_group a USING(age_group_key) WHERE vaccine_name='BCG' AND age_group='0-1';
SELECT district_name,block_name,village_name,SUM(dose_count) FROM fact_vaccination f JOIN dim_village v USING(village_key) GROUP BY district_name,block_name,village_name;
