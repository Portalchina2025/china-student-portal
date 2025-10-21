-- Remove rooms and room_options columns from universities table

ALTER TABLE universities DROP COLUMN IF EXISTS rooms;
ALTER TABLE universities DROP COLUMN IF EXISTS room_options;
