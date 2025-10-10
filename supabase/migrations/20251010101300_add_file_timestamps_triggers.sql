-- Migration: Add updated_at triggers for file-related tables
-- Description: Ensures updated_at timestamps are automatically updated on file metadata changes

-- The update_updated_at_column() function already exists from the initial migration
-- We just need to add triggers for tables that don't have them

-- Add trigger for documents table (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'update_documents_updated_at'
  ) THEN
    -- First, add updated_at column if it doesn't exist
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'documents'
      AND column_name = 'updated_at'
    ) THEN
      ALTER TABLE public.documents ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
    END IF;

    -- Create trigger
    CREATE TRIGGER update_documents_updated_at
      BEFORE UPDATE ON public.documents
      FOR EACH ROW
      EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

-- Add trigger for visa_info table (if not already exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'update_visa_info_updated_at'
  ) THEN
    CREATE TRIGGER update_visa_info_updated_at
      BEFORE UPDATE ON public.visa_info
      FOR EACH ROW
      EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

-- Add trigger for currency_exchange_info table (if not already exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
    WHERE tgname = 'update_currency_exchange_info_updated_at'
  ) THEN
    CREATE TRIGGER update_currency_exchange_info_updated_at
      BEFORE UPDATE ON public.currency_exchange_info
      FOR EACH ROW
      EXECUTE FUNCTION public.update_updated_at_column();
  END IF;
END $$;

-- Add comment for documentation
COMMENT ON TRIGGER update_documents_updated_at ON public.documents IS 'Automatically updates updated_at timestamp on row modification';
COMMENT ON TRIGGER update_visa_info_updated_at ON public.visa_info IS 'Automatically updates updated_at timestamp on row modification';
COMMENT ON TRIGGER update_currency_exchange_info_updated_at ON public.currency_exchange_info IS 'Automatically updates updated_at timestamp on row modification';
