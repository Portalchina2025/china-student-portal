-- Add university_id and university_city to transfer_requests
ALTER TABLE transfer_requests
ADD COLUMN university_id uuid REFERENCES universities(id) ON DELETE SET NULL,
ADD COLUMN university_city text;

-- Add comment explaining the fields
COMMENT ON COLUMN transfer_requests.university_id IS 'Reference to the university for transfer';
COMMENT ON COLUMN transfer_requests.university_city IS 'City of the university for transfer';
