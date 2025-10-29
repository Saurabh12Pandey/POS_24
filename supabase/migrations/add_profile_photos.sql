/*
  # Add Profile Photos and Phone Number Support
  
  ## Changes
  - Add `phone_number` column to users table
  - Add `profile_photo` column to users table (Base64 encoded images)
  - Add `license_key` column to users table (links user to shop)
  
  ## Migration Date
  2025-10-15
*/

-- Add phone_number column to users table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'phone_number'
    ) THEN
        ALTER TABLE users ADD COLUMN phone_number text;
        COMMENT ON COLUMN users.phone_number IS 'Contact phone number for the user';
    END IF;
END $$;

-- Add profile_photo column to users table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'profile_photo'
    ) THEN
        ALTER TABLE users ADD COLUMN profile_photo text;
        COMMENT ON COLUMN users.profile_photo IS 'Base64 encoded profile photo or URL to profile image';
    END IF;
END $$;

-- Add license_key column to users table if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'users' AND column_name = 'license_key'
    ) THEN
        ALTER TABLE users ADD COLUMN license_key text;
        
        -- Add foreign key constraint
        ALTER TABLE users 
        ADD CONSTRAINT fk_users_license_key 
        FOREIGN KEY (license_key) 
        REFERENCES shop_config(license_key);
        
        COMMENT ON COLUMN users.license_key IS 'License key linking user to shop configuration';
    END IF;
END $$;

-- Create index for license_key lookups
CREATE INDEX IF NOT EXISTS idx_users_license_key ON users(license_key);

-- Update RLS policies to include license_key checks (optional, for multi-tenant support)
-- This ensures users can only see other users with the same license
DROP POLICY IF EXISTS "Admins can read all users" ON users;

CREATE POLICY "Admins can read all users"
  ON users FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM users u
      WHERE u.id = auth.uid()
      AND u.role = 'admin'
      AND (u.license_key = users.license_key OR u.license_key IS NULL OR users.license_key IS NULL)
    )
  );