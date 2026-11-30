-- ============================================================================
-- Migration 006: Performance Indexes and Query Optimizations
-- Project: Village Health and Vaccination Tracker
-- ============================================================================

USE village_health;

-- Composite index for member dose timeline queries
SET @ixsql = (
  SELECT IF(COUNT(*) = 0, 
    'CREATE INDEX ix_dose_member_date ON dose_records(member_id, date_given)', 
    'SELECT 1') 
  FROM information_schema.statistics 
  WHERE table_schema = DATABASE() AND table_name = 'dose_records' AND index_name = 'ix_dose_member_date'
);
PREPARE ixstmt FROM @ixsql;
EXECUTE ixstmt;
DEALLOCATE PREPARE ixstmt;

-- Composite covering index for village household lookups
SET @ixsql = (
  SELECT IF(COUNT(*) = 0, 
    'CREATE INDEX ix_household_village ON households(village_id, id)', 
    'SELECT 1') 
  FROM information_schema.statistics 
  WHERE table_schema = DATABASE() AND table_name = 'households' AND index_name = 'ix_household_village'
);
PREPARE ixstmt FROM @ixsql;
EXECUTE ixstmt;
DEALLOCATE PREPARE ixstmt;

-- Fulltext inverted index for fast name searches
SET @ixsql = (
  SELECT IF(COUNT(*) = 0, 
    'ALTER TABLE members ADD FULLTEXT INDEX ft_member_name(first_name, last_name)', 
    'SELECT 1') 
  FROM information_schema.statistics 
  WHERE table_schema = DATABASE() AND table_name = 'members' AND index_name = 'ft_member_name'
);
PREPARE ixstmt FROM @ixsql;
EXECUTE ixstmt;
DEALLOCATE PREPARE ixstmt;

-- Composite index for camp scheduling queries
SET @ixsql = (
  SELECT IF(COUNT(*) = 0, 
    'CREATE INDEX idx_camps_date_status ON vaccination_camps(camp_date, status)', 
    'SELECT 1') 
  FROM information_schema.statistics 
  WHERE table_schema = DATABASE() AND table_name = 'vaccination_camps' AND index_name = 'idx_camps_date_status'
);
PREPARE ixstmt FROM @ixsql;
EXECUTE ixstmt;
DEALLOCATE PREPARE ixstmt;

-- Composite index for appointment workflow
SET @ixsql = (
  SELECT IF(COUNT(*) = 0, 
    'CREATE INDEX idx_appts_status_date ON appointments(status, appointment_date)', 
    'SELECT 1') 
  FROM information_schema.statistics 
  WHERE table_schema = DATABASE() AND table_name = 'appointments' AND index_name = 'idx_appts_status_date'
);
PREPARE ixstmt FROM @ixsql;
EXECUTE ixstmt;
DEALLOCATE PREPARE ixstmt;
