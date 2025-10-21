-- Update partnership_requests table for referral program
-- Remove old fields and add new ones for student and friend contacts

ALTER TABLE public.partnership_requests
  -- Make old fields nullable
  ALTER COLUMN full_name DROP NOT NULL,
  ALTER COLUMN email DROP NOT NULL,
  ALTER COLUMN phone DROP NOT NULL,

  -- Add new fields for referral program
  ADD COLUMN IF NOT EXISTS friend_telegram TEXT,
  ADD COLUMN IF NOT EXISTS friend_phone TEXT;

-- Update existing telegram and phone columns (they already exist)
-- No changes needed for telegram and phone as they're already in the table
