# Exam and viva map

| Syllabus topic | File / section | Demonstration |
|---|---|---|
| DDL, keys, constraints, ER/EER, hierarchy, network, JSON | 01_schema_ddl.sql | CREATE/ALTER practice, FK/UNIQUE, subtype tables, recursive CTE |
| 1NF through 5NF, dependencies, Armstrong axioms, closure, denormalization | 02_normalization.sql | norm_* tables and closure comments; summary refresh query |
| Sample data and anomalies | 03_seed_data.sql | `npm run seed` creates 560 members incl zero dose and overdue cases |
| DML, joins, sets, aggregates, windows, subqueries, views | 04_queries_dml_joins.sql | executable SQL statements and portal views |
| Relational algebra/calculus | 05_relational_algebra_calculus.md | 9 query mappings, including division |
| Procedures, functions, triggers, events | 06_procedures_functions_triggers.sql | sp_record_dose, calculate_age, next_due_date, coverage_percent, triggers/event |
| ACID, TCL, isolation, locks, MVCC, schedules, recovery | 07_transactions_concurrency.sql | runnable transaction snippets and two-session instructions |
| Storage, indexes, optimization | 08_indexing_optimization.sql | index DDL, EXPLAIN/ANALYZE, plan notes |
| Roles, grants, encryption, audit, injection, backup | 09_security.sql | roles/grants and parameterization examples |
| Partitioning, distributed concepts, warehouse, OLAP | 10_distributed_warehouse.sql | single-machine warehouse simulation and OLAP queries |
| Metadata, architecture, tiers, DBMS components | 11_metadata_architecture.sql | information_schema/performance_schema queries |
