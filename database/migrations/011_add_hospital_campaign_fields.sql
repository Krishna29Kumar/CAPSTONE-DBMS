-- ============================================================================
-- Migration 011: Add comprehensive campaign fields for Hospital Authority
-- ============================================================================

ALTER TABLE vaccination_camps
  ADD COLUMN IF NOT EXISTS campaign_type VARCHAR(100) DEFAULT 'General Health & Vaccination',
  ADD COLUMN IF NOT EXISTS venue VARCHAR(200) DEFAULT 'Gram Panchayat Hall / Health Sub-Center',
  ADD COLUMN IF NOT EXISTS target_doses INT DEFAULT 100,
  ADD COLUMN IF NOT EXISTS required_staff VARCHAR(255) DEFAULT '1 Doctor, 2 Nurses, 2 ASHA Workers',
  ADD COLUMN IF NOT EXISTS required_supplies TEXT NULL,
  ADD COLUMN IF NOT EXISTS target_age_group VARCHAR(100) DEFAULT 'All Age Groups',
  ADD COLUMN IF NOT EXISTS timing VARCHAR(50) DEFAULT '09:00 AM - 04:00 PM',
  ADD COLUMN IF NOT EXISTS hospital_id INT NULL;
