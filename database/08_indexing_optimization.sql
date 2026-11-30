USE village_health;
-- InnoDB stores rows in PK B+-tree order (clustered); secondary index entries point to PK rows.
-- B+-trees keep data at leaves and support range scans. Heap = unordered pages; sequential = sorted; hash = equality lookup.
-- Pages are cached in the buffer pool. Dense index has an entry per row; sparse index samples ordered pages.
SHOW VARIABLES LIKE 'innodb_buffer_pool_size';
SET @ixsql=(SELECT IF(COUNT(*)=0,'CREATE INDEX ix_dose_member_date ON dose_records(member_id,date_given)','SELECT 1') FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name='dose_records' AND index_name='ix_dose_member_date'); PREPARE ixstmt FROM @ixsql; EXECUTE ixstmt; DEALLOCATE PREPARE ixstmt;
SET @ixsql=(SELECT IF(COUNT(*)=0,'CREATE INDEX ix_household_village ON households(village_id,id)','SELECT 1') FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name='households' AND index_name='ix_household_village'); PREPARE ixstmt FROM @ixsql; EXECUTE ixstmt; DEALLOCATE PREPARE ixstmt;
-- Leftmost prefix: member_id,date_given can use member_id alone; date_given alone usually cannot.
-- Covering index can satisfy a query from index values without fetching the base row.
EXPLAIN SELECT h.village_id,COUNT(DISTINCT m.id) FROM households h JOIN members m ON m.household_id=h.id LEFT JOIN dose_records dr ON dr.member_id=m.id GROUP BY h.village_id;
SET @ixsql=(SELECT IF(COUNT(*)=0,'ALTER TABLE members ADD FULLTEXT INDEX ft_member_name(first_name,last_name)','SELECT 1') FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name='members' AND index_name='ft_member_name'); PREPARE ixstmt FROM @ixsql; EXECUTE ixstmt; DEALLOCATE PREPARE ixstmt;
-- FULLTEXT is an inverted index suitable for token text search; try: SELECT id FROM members WHERE MATCH(first_name,last_name) AGAINST('Asha' IN NATURAL LANGUAGE MODE);
-- MySQL does not provide general bitmap indexes. Low-cardinality filters can use a normal B-tree or be combined with other predicates.
-- MEMORY engine can create HASH indexes; InnoDB adaptive hash is an internal optimization, not a user-managed index.
EXPLAIN ANALYZE SELECT h.village_id,COUNT(DISTINCT m.id),COUNT(DISTINCT CASE WHEN dr.status='given' THEN m.id END) FROM households h JOIN members m ON m.household_id=h.id LEFT JOIN dose_records dr ON dr.member_id=m.id GROUP BY h.village_id;
-- Read EXPLAIN: type access method, key chosen index, rows estimate, Extra notes sorting/temp tables; ANALYZE adds actual time/rows.
-- Rewrite: correlated count subquery can often become grouped JOIN; compare plans before choosing.
SELECT v.id,x.member_count FROM villages v LEFT JOIN (SELECT h.village_id,COUNT(*) member_count FROM households h JOIN members m ON m.household_id=h.id GROUP BY h.village_id) x ON x.village_id=v.id;
