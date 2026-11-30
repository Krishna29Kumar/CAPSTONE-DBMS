USE village_health;
-- Data dictionary queries: table/column metadata, keys, indexes, constraints, estimated row counts.
SELECT table_name,engine,table_rows FROM information_schema.tables WHERE table_schema=DATABASE();
SELECT table_name,column_name,column_type,is_nullable,column_default FROM information_schema.columns WHERE table_schema=DATABASE() ORDER BY table_name,ordinal_position;
SELECT table_name,index_name,column_name,non_unique FROM information_schema.statistics WHERE table_schema=DATABASE() ORDER BY table_name,index_name,seq_in_index;
SELECT table_name,constraint_name,constraint_type FROM information_schema.table_constraints WHERE table_schema=DATABASE();
SELECT * FROM performance_schema.table_io_waits_summary_by_table WHERE object_schema=DATABASE();
SHOW CREATE TABLE dose_records; DESCRIBE members;
-- Three schema levels: physical = InnoDB pages/indexes/tablespaces; logical = tables and keys; view = portal views.
-- Physical independence example: add an index while app keeps querying the same view. Logical independence: add a nullable attribute without changing the view.
-- 1-tier: UI and DB together; 2-tier: client connects to DB; this project is 3-tier React -> Express -> MySQL.
-- MySQL storage manager: buffer pool, file/page management, transaction manager. Query processor: parser, optimizer, executor.
