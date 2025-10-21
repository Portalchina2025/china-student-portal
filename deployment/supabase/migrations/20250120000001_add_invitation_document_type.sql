-- Add 'invitation' document type to document_type enum
-- This type is used for storing university invitation letters

ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'invitation';
