# Database Architecture & Migration Guide: Village Health Tracker

This folder contains the complete relational schema, automated migrations, stored programs, triggers, indexes, and analytical star-schema warehouse for the **Village Health and Vaccination Tracker** application.

It is designed and tested for **MySQL 8.4+ on macOS ARM64 (Apple Silicon)**.

---

## 1. Connection & Server Parameters

| Parameter | Value | Description |
|---|---|---|
| **RDBMS Engine** | MySQL 8.4+ (InnoDB Engine) | ACID-compliant relational database |
| **Architecture** | macOS ARM64 (Apple Silicon) | Native Homebrew installation |
| **Host** | `127.0.0.1` | Local loopback interface (uses TCP) |
| **Port** | `3306` | Default MySQL port |
| **Dedicated Database** | `village_health` | Isolated database; does not overwrite existing schemas |
| **Character Set** | `utf8mb4` | Full Unicode support including multilingual strings |
| **Collation** | `utf8mb4_unicode_ci` | Standard Unicode case-insensitive sorting |

Credentials are configured exclusively via the root `.env` file and are never committed to version control.

---

## 2. Directory Structure

```text
database/
├── migrate.js                      # Automated Node.js migration runner
├── schema.sql                      # Single-file master schema (ideal for MySQL Workbench)
├── migrations/                     # Ordered, modular migration scripts
│   ├── 001_create_database_and_core_tables.sql
│   ├── 002_create_eer_and_multivalued_tables.sql
│   ├── 003_create_reporting_and_audit_tables.sql
│   ├── 004_create_views.sql
│   ├── 005_create_procedures_functions_triggers.sql
│   ├── 006_create_indexes_and_optimizations.sql
│   ├── 007_create_warehouse_star_schema.sql
│   └── 008_create_security_roles.sql
├── 01_create_database.sql          # Core OLTP baseline
├── 01_schema_ddl.sql               # Additive EER subtypes & DDL demonstration
├── 02_normalization.sql            # 1NF through 5NF & denormalized cache table
├── 02_seed_masters.sql             # SQL master lookup records
├── 03_seed_data.sql                # Data generation guide
├── 03_views_and_queries.sql        # Baseline views and rollup queries
├── 04_queries_dml_joins.sql        # Joins, subqueries, and window functions
├── 04_test_queries.sql             # Verification test suite
├── 05_relational_algebra_calculus.md # Relational theory & query mapping
├── 06_procedures_functions_triggers.sql # Stored logic and business validation
├── 07_transactions_concurrency.sql # Concurrency & isolation levels
├── 08_indexing_optimization.sql    # B+ Tree indexes and EXPLAIN plans
├── 09_security.sql                 # Roles and access grants
├── 10_distributed_warehouse.sql    # Star schema and ETL procedure
├── 11_metadata_architecture.sql    # Information schema queries & architecture
└── 12_exam_viva_mapping.md         # Concept reference map
```

---

## 3. Relational Schema & Entity Relationships

### Core Hierarchy & Relationships
- **Districts $\rightarrow$ Blocks $\rightarrow$ Villages $\rightarrow$ Households $\rightarrow$ Members**:
  - `districts` (1) $\rightarrow$ (N) `blocks`: Cascading foreign key on `district_id`.
  - `blocks` (1) $\rightarrow$ (N) `villages`: Cascading foreign key on `block_id`.
  - `villages` (1) $\rightarrow$ (N) `households`: Cascading foreign key on `village_id`.
  - `households` (1) $\rightarrow$ (N) `members`: Cascading foreign key on `household_id`.
- **Vaccination Domain**:
  - `vaccines` (1) $\rightarrow$ (N) `dose_records`: Restricted foreign key on `vaccine_id`.
  - `members` (1) $\rightarrow$ (N) `dose_records`: Cascading foreign key on `member_id`.
  - Candidate Key / Unique Constraint: `(member_id, vaccine_id, dose_number)` prevents duplicate doses.
- **Appointments & Outreach**:
  - `appointments`: Links `members`, `users` (doctors), and `vaccines`.
  - `vaccination_camps`: Links `villages` and `users` (organizers).
  - `notifications`: Scoped alerts linked to `users`.

### Extended EER Subtypes & Multivalued Modeling
- **Supertype / Subtype Specialization**:
  - `users` (Supertype) $\rightarrow$ `doctors`, `managers`, `dm_officers`, `citizens` (Subtypes) via shared primary key (`user_id`).
- **Multivalued Attributes**:
  - `member_languages`: Composite primary key `(member_id, language_name)`.
  - `member_chronic_conditions`: Composite primary key `(member_id, condition_name)`.
  - `member_medical_profiles`: JSON attribute data type with validation.
- **Many-to-Many Relationships**:
  - `doctor_villages`: Composite primary key `(doctor_id, village_id)`.

### Stored Programs & Data Integrity
- **Stored Procedures**:
  - `sp_record_dose(p_member, p_vaccine, p_dose, p_date, p_user, p_batch, OUT p_new_id)`: Atomically inserts a dose and returns the generated primary key.
  - `sp_load_warehouse()`: Orchestrates the ETL pipeline, loading dimensions (`dim_date`, `dim_village`, `dim_vaccine`, `dim_member_age_group`), facts (`fact_vaccination`), and refreshing `dm_vaccination_mart`.
- **Stored Functions**:
  - `calculate_age(p_dob)`: Calculates age in years deterministically.
  - `next_due_date(p_member, p_vaccine)`: Calculates next scheduled due date based on age and dosage gap days.
  - `coverage_percent(p_village)`: Returns live coverage ratio for a village.
- **Triggers**:
  - `bi_dose_validate` (BEFORE INSERT on `dose_records`): Validates dose number $> 0$, verifies minimum age requirement, prevents duplicates, and validates minimum interval between sequential doses.
  - `ai_dose_notify` (AFTER INSERT on `dose_records`): Generates a household alert notification and incrementally refreshes `village_coverage_summary`.
  - `bu_dose_audit` (BEFORE UPDATE on `dose_records`): Captures previous and new row snapshots as JSON into `audit_log`.
  - `bd_dose_audit` (BEFORE DELETE on `dose_records`): Captures deleted records into `audit_log`.

---

## 4. How to Run Migrations Locally

### Option A: Automated Runner (Recommended)

From the project root:

```bash
# 1. Run migrations against MySQL 8.4
npm run db:migrate

# 2. Seed demo population and realistic dosage timeline
npm run seed

# 3. Populate Star-Schema Data Warehouse facts
mysql -h 127.0.0.1 -P 3306 -u root village_health -e "CALL sp_load_warehouse();"
```

The migration runner reads configuration directly from `.env`, creates the dedicated `village_health` database if absent, and tracks applied migrations in `schema_migrations`.

### Option B: Single-File Import via MySQL CLI

```bash
mysql -h 127.0.0.1 -P 3306 -u root < database/schema.sql
npm run seed
mysql -h 127.0.0.1 -P 3306 -u root village_health -e "CALL sp_load_warehouse();"
```

---

## 5. Viewing & Managing in MySQL Workbench

You can visually inspect, query, and manage the `village_health` database directly in MySQL Workbench on macOS:

1. **Launch MySQL Workbench**:
   Open MySQL Workbench (`/Applications/MySQLWorkbench.app`).
2. **Create or Open Connection**:
   - **Connection Name**: `Local MySQL 8.4`
   - **Hostname**: `127.0.0.1`
   - **Port**: `3306`
   - **Username**: `root` (or configured app user)
   - **Default Schema**: `village_health`
   - Click **Test Connection** $\rightarrow$ **OK**.
3. **Explore Schema Objects**:
   - In the left sidebar **Schemas** panel, expand `village_health`.
   - **Tables**: Right-click any table (e.g., `members`, `dose_records`, `fact_vaccination`) and choose **Select Rows - Limit 1000**.
   - **Views**: Inspect `vw_village_coverage`, `vw_overdue_members`, and `v_district_summary`.
   - **Stored Procedures**: Expand **Stored Procedures** to view or execute `sp_record_dose` and `sp_load_warehouse`.
   - **Functions**: Inspect `calculate_age`, `coverage_percent`, and `next_due_date`.
4. **Generate Visual EER Diagram**:
   - Go to top menu: **Database** $\rightarrow$ **Reverse Engineer...**
   - Select your connection $\rightarrow$ Next.
   - Choose `village_health` schema $\rightarrow$ Next.
   - Click **Execute** $\rightarrow$ Workbench will draw the complete Entity-Relationship diagram showing all primary keys, foreign keys, and table relationships.
5. **Run Master Schema from Workbench**:
   - Go to **File** $\rightarrow$ **Open SQL Script...**
   - Select `database/schema.sql`.
   - Click the yellow lightning bolt icon (**Execute**) to run the entire script.

---

## 6. Verification and Test Queries

Run the test query suite:

```bash
mysql -h 127.0.0.1 -P 3306 -u root village_health < database/04_test_queries.sql
```

Useful analytical check queries:

```sql
-- 1. Village vaccination coverage overview
SELECT * FROM vw_village_coverage ORDER BY coverage_pct ASC;

-- 2. District KPI summary
SELECT * FROM v_district_summary;

-- 3. Warehouse star-schema rollup
SELECT 
  v.district_name, 
  v.block_name, 
  va.vaccine_name, 
  SUM(f.dose_count) AS total_doses
FROM fact_vaccination f
JOIN dim_village v ON v.village_key = f.village_key
JOIN dim_vaccine va ON va.vaccine_key = f.vaccine_key
GROUP BY v.district_name, v.block_name, va.vaccine_name;
```
