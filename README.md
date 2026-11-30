# Village Health and Vaccination Tracker

Yeh project React (screen), Express (application server) aur MySQL 8 (database) par chalta hai. Isme Nandurbar ke district, blocks, villages, households, members, vaccines, doses aur portals ka demo hai. Database files syllabus concepts ko example SQL ke saath dikhate hain. Distributed setup aur point-in-time recovery yahan samjhaye/simulate kiye gaye hain; alag servers par configure nahi kiye gaye.

## 1. Mac par zaroori tools

Terminal kholo. Homebrew install na ho to official installer `https://brew.sh` se install karo, phir `brew --version` check karo. MySQL 8 ke liye:

```sh
brew install mysql@8.4
brew services start mysql@8.4
/opt/homebrew/opt/mysql@8.4/bin/mysql --version
mysql_secure_installation
```

Secure installation ke prompts dhyan se follow karo aur apna root password yaad rakho. MySQL Workbench optional visual tool hai:

```sh
brew install --cask mysqlworkbench
```

Node.js chahiye. Homebrew se `brew install node` chalao, ya nvm ke official setup se LTS Node lo. Version check: `node --version` aur `npm --version`.

Apple Silicon par `mysql: command not found` aaye to Homebrew path ` /opt/homebrew/bin` shell PATH mein hona chahiye. zsh ke liye `echo 'export PATH="/opt/homebrew/bin:$PATH"' >> ~/.zprofile` chala kar naya Terminal kholo.

## 2. MySQL connect aur app user

Terminal se: `mysql -u root -p`. Workbench mein New Connection banao: Host `127.0.0.1`, Port `3306`, Username `root`; password store karna optional hai. App ke liye least-privilege account aur roles `database/09_security.sql` mein diye hain. SQL ko administrator account se chalao; demo password ko apne private strong password se badlo. App `.env` mein DB_HOST, DB_USER, DB_PASSWORD, DB_NAME aur private JWT_SECRET rakho. `.env` ko share/commit mat karo.

## 3. Database setup aur migrations

### Option A: Automated migration (Sabse aasan)
Sabhi tables, views, stored procedures, triggers aur warehouse star-schema ko ek command se chalayein:

```sh
# 1. Run migrations
npm run db:migrate

# 2. Seed demo data
npm run seed

# 3. Warehouse facts load karein
mysql -h 127.0.0.1 -P 3306 -u root village_health -e "CALL sp_load_warehouse();"
```

### Option B: Master Schema file se (MySQL Workbench / CLI)
MySQL Workbench mein `database/schema.sql` khol kar Execute karein, ya Terminal se:

```sh
mysql -h 127.0.0.1 -P 3306 -u root < database/schema.sql
npm run seed
mysql -h 127.0.0.1 -P 3306 -u root village_health -e "CALL sp_load_warehouse();"
```

### Option C: Manual individual scripts
Detail study ya viva ke liye individual step scripts:
```sh
mysql -u root -p < database/01_create_database.sql
mysql -u root -p < database/01_schema_ddl.sql
mysql -u root -p < database/02_normalization.sql
npm run seed
mysql -u root -p < database/04_queries_dml_joins.sql
mysql -u root -p < database/06_procedures_functions_triggers.sql
mysql -u root -p < database/07_transactions_concurrency.sql
mysql -u root -p < database/08_indexing_optimization.sql
mysql -u root -p < database/09_security.sql
mysql -u root -p < database/10_distributed_warehouse.sql
mysql -u root -p -e "USE village_health; CALL sp_load_warehouse();"
mysql -u root -p < database/11_metadata_architecture.sql
```

`03_seed_data.sql` generator ka note hai; seed ko `npm run seed` se chalao. `05_relational_algebra_calculus.md` aur `12_exam_viva_mapping.md` padhne wali guides hain, SQL nahi. Files beginner demonstrations hain; DDL examples ko live user data wale production database par bina review ke mat chalana. Successful SQL command aam taur par `Query OK` dikhata hai. `01_create_database.sql` purana base schema hai aur tables dobara banata hai; existing data sambhal kar hi use karo.

## 4. App start aur demo sign-ins

Project folder se `cp .env.example .env` karo, `.env` values set karo. Phir `npm --prefix backend install` aur `npm --prefix frontend install` chalao. Database ready hone ke baad `npm run seed` seed data ko dobara bana dega. Backend: `npm run dev:backend`; alag Terminal tab mein frontend: `npm run dev:frontend`. Browser mein `http://localhost:5173`; API health `http://localhost:4000/api/health`.

Sab demo passwords `Health@2026` hain:

| Portal | Email |
|---|---|
| Citizen/household | family01@villagehealth.in |
| Doctor | doctor1@villagehealth.in |
| Block manager | manager1@villagehealth.in |
| District officer | dm@villagehealth.in |

Yeh sirf local demo logins hain. Bahar share/use karne se pehle change karo.

## 5. Database files kya sikhati hain

- `01_schema_ddl.sql`: table links ko family tree jaisa samjho; PK pehchan hai, FK sambandh hai. Practice DDL scratch table par hai.
- `02_normalization.sql`: repeated vaccine columns ko alag saaf tables mein baantna, jaise samaan ko label wale dabbon mein rakhna. Summary table report ko tez karne ka denormalized cache hai.
- `03_seed_data.sql`: Node generator 560 members, zero-dose aur partial/overdue records banata hai.
- `04_queries_dml_joins.sql`: tables ko jodkar sawalon ke jawab nikalta hai; views portal ke liye saved query jaise hain.
- `05_relational_algebra_calculus.md`: wahi query ideas symbols aur SQL mein.
- `06_procedures_functions_triggers.sql`: procedure kaam ke steps bundle karta hai; trigger insert ke baad notification/audit mein madad karta hai. MySQL stored programs Oracle PL/SQL ka equivalent demo hain.
- `07_transactions_concurrency.sql`: transaction ko ek saath commit/rollback hone wala kaam samjho; two-session locking examples.
- `08_indexing_optimization.sql`: index kitaab ke index jaisa; EXPLAIN batata hai query ka rasta.
- `09_security.sql`: roles kam se kam access dete hain; parameterized query input ko data hi rakhti hai.
- `10_distributed_warehouse.sql`: analytics ke liye alag star-schema, ek hi machine par simulation.
- `11_metadata_architecture.sql`: information_schema database ki directory jaisa.
- `12_exam_viva_mapping.md`: teacher ko concept dikhane ke liye seedha file map.

## 6. Two-session transaction demos

Do Terminal tabs kholo. Dono mein `mysql -u root -p village_health` chalao. `07_transactions_concurrency.sql` ke Session A/Session B comments ke steps ko line-by-line follow karo. Pehle low isolation par dirty read dekho, phir READ COMMITTED/REPEATABLE READ/ SERIALIZABLE set karke repeat reads compare karo. Deadlock ke liye A ek row lock kare aur B doosri; phir dono ulta row maangein. Victim ke baad `SHOW ENGINE INNODB STATUS\G` se report dekho. Demo ke baad test transaction rollback karo.

## 7. Common Mac fixes

- Port busy: `brew services list` dekho; doosri MySQL service band karo, ya existing DB ko band kiye bina alternate port configure karo.
- `mysql` command nahi: `brew --prefix` dekho, Apple Silicon path `/opt/homebrew/bin` ko PATH mein add karo; Intel Mac par aam taur par `/usr/local/bin` hota hai.
- Access denied: username/password, host (`localhost` vs `127.0.0.1`) aur grants check karo; root password reset karne se pehle local setup instructions padh lo.
- Auth plugin error: MySQL server aur mysql2 driver update karo; app ko supported account/plugin do, root ko app account ke roop mein use na karo.
- Workbench connect nahi: service, host, port 3306, firewall aur credentials check karo.
- `brew services` fail: `brew services list` aur MySQL error log dekho; service restart se pehle existing database files delete mat karo.

## Concept map

Har topic aur exact query ke liye [`database/12_exam_viva_mapping.md`](database/12_exam_viva_mapping.md) dekho. Is project mein source-replica, sharding, CAP aur BASE sirf documented hain. WAL/binlog recovery ka overview/commands diye gaye hain, PITR exercise perform nahi ki gayi. Warehouse ek local MySQL simulation hai. DM portal ka Warehouse analytics tab `/api/dm/analytics` se warehouse fact data padhta hai; ETL ko `CALL sp_load_warehouse()` se refresh karo.
