-- Two-session concurrency lab. Open two mysql terminals and run the marked commands.
USE village_health;
-- ACID: atomicity rolls back whole unit; consistency obeys FKs/unique dose key;
-- isolation controls concurrent visibility; durability keeps committed rows after restart.
START TRANSACTION; SAVEPOINT before_change; UPDATE villages SET population=population WHERE id=-1; ROLLBACK TO SAVEPOINT before_change; ROLLBACK;
START TRANSACTION; SELECT id FROM members LIMIT 1 FOR UPDATE; SELECT id FROM members LIMIT 1 FOR SHARE; COMMIT;
-- Node records dose inside connection.beginTransaction(); stock/notification belong in same unit where stock exists.
-- Session A: SET SESSION TRANSACTION ISOLATION LEVEL READ UNCOMMITTED; START TRANSACTION; SELECT population FROM villages WHERE id=1;
-- Session B: START TRANSACTION; UPDATE villages SET population=population+1 WHERE id=1; (pause before commit)
-- Session A can observe a dirty value at READ UNCOMMITTED. Session B: ROLLBACK.
-- At READ COMMITTED, repeat SELECT in A after B commits an update: non-repeatable read can occur.
-- At REPEATABLE READ, repeat a range SELECT in A; new matching rows may be hidden in its snapshot.
-- SERIALIZABLE uses stronger locking to prevent conflicting phantom inserts.
-- MVCC: InnoDB consistent reads use an undo-backed snapshot; row locks coordinate writers.
-- Timestamp ordering assigns transaction timestamps and orders reads/writes; InnoDB primarily uses MVCC + locks.
-- Two-phase locking: acquire locks, then release them after transaction completion (strict 2PL behavior).
-- Deadlock demo: Session A locks village 1; Session B locks village 2; A requests 2; B requests 1.
-- InnoDB detects cycle and rolls back a victim. Inspect: SHOW ENGINE INNODB STATUS\G
-- Schedule S1: T1:R(A), T2:R(A), T1:W(A), T2:W(A). Conflict graph T2->T1 and T1->T2: not conflict-serializable; view-serializable? generally no; recoverable if T2 waits to commit.
-- S2: T1:W(A), T1:COMMIT, T2:R(A), T2:COMMIT. Graph T1->T2; conflict/view serializable and recoverable.
-- S3: T1:W(A), T2:R(A), T1:ABORT. Dirty read makes it unrecoverable and cascading rollback is needed.
-- Recovery: InnoDB redo log reapplies committed changes; undo log supports rollback/MVCC; binary log supports replication/PITR.
-- Checkpoints flush dirty pages. Shadow paging is an alternative copy-on-write approach, not the InnoDB recovery method.
SHOW VARIABLES LIKE 'innodb_flush_log_at_trx_commit'; SHOW VARIABLES LIKE 'log_bin';
-- Backup: mysqldump -u root -p --single-transaction village_health > village_health.sql
-- PITR: restore base dump, then mysqlbinlog --start-datetime=... binlog.000xyz | mysql -u root -p
