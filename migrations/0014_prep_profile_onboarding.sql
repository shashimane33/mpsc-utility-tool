-- 0014_prep_profile_onboarding.sql
-- Additive profile fields for Google OAuth seeding, WhatsApp opt-in, prep stage, district, onboarding modal, and soft-delete support.

ALTER TABLE prep_user_profiles ADD COLUMN email TEXT;
ALTER TABLE prep_user_profiles ADD COLUMN whatsapp_number TEXT;
ALTER TABLE prep_user_profiles ADD COLUMN whatsapp_opt_in INTEGER NOT NULL DEFAULT 0;
ALTER TABLE prep_user_profiles ADD COLUMN prep_stage TEXT;
ALTER TABLE prep_user_profiles ADD COLUMN district TEXT;
ALTER TABLE prep_user_profiles ADD COLUMN onboarding_completed INTEGER NOT NULL DEFAULT 0;
ALTER TABLE prep_user_profiles ADD COLUMN deleted_at TEXT;

CREATE INDEX IF NOT EXISTS idx_prep_user_profiles_deleted_at
  ON prep_user_profiles(deleted_at);
