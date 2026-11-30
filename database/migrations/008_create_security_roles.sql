-- ============================================================================
-- Migration 008: Security Roles and Least-Privilege Grants
-- Project: Village Health and Vaccination Tracker
-- ============================================================================

USE village_health;

-- Create security roles if not present
CREATE ROLE IF NOT EXISTS 
  app_citizen,
  app_doctor,
  app_manager,
  app_dm,
  app_readonly_analyst;

-- Grants for citizen role (scoped view)
GRANT SELECT ON village_health.v_citizen_family_status TO app_citizen;

-- Grants for doctor role (due list, dose entry procedure)
GRANT SELECT ON village_health.v_doctor_due_list TO app_doctor;
GRANT SELECT, INSERT, UPDATE ON village_health.dose_records TO app_doctor;
GRANT EXECUTE ON PROCEDURE village_health.sp_record_dose TO app_doctor;

-- Grants for block manager role
GRANT SELECT ON village_health.v_block_coverage TO app_manager;
GRANT SELECT ON village_health.vw_village_coverage TO app_manager;

-- Grants for district magistrate role
GRANT SELECT ON village_health.v_district_summary TO app_dm;
GRANT SELECT ON village_health.vw_village_coverage TO app_dm;
GRANT SELECT ON village_health.dm_vaccination_mart TO app_dm;

-- Grants for reporting/analyst role
GRANT SELECT ON village_health.village_coverage_summary TO app_readonly_analyst;
GRANT SELECT ON village_health.fact_vaccination TO app_readonly_analyst;
GRANT SELECT ON village_health.dim_date TO app_readonly_analyst;
GRANT SELECT ON village_health.dim_village TO app_readonly_analyst;
GRANT SELECT ON village_health.dim_vaccine TO app_readonly_analyst;
GRANT SELECT ON village_health.dim_member_age_group TO app_readonly_analyst;
