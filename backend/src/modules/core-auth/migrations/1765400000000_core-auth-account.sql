-- Up Migration
-- Extra account/onboarding metadata for core-auth module.
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS birth_year INTEGER;

-- Down Migration
ALTER TABLE profiles DROP COLUMN IF EXISTS birth_year;
