-- Add foreign key constraint from dormitory_requests to universities

ALTER TABLE dormitory_requests
ADD CONSTRAINT dormitory_requests_university_id_fkey
FOREIGN KEY (university_id)
REFERENCES universities(id)
ON DELETE SET NULL;
