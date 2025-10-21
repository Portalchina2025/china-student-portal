-- Update notifications table to support entity-based notifications

-- Rename is_read to read for consistency
ALTER TABLE public.notifications RENAME COLUMN is_read TO read;

-- Add new columns
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS entity_type public.notification_entity_type,
  ADD COLUMN IF NOT EXISTS entity_id UUID,
  ADD COLUMN IF NOT EXISTS link TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Update existing type column to allow NULL temporarily
ALTER TABLE public.notifications ALTER COLUMN type DROP NOT NULL;

-- Create index for entity lookups
CREATE INDEX IF NOT EXISTS idx_notifications_entity ON public.notifications(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id_read ON public.notifications(user_id, read);
