-- Add attachment_url field to transfer_requests
ALTER TABLE transfer_requests
ADD COLUMN attachment_url text;

COMMENT ON COLUMN transfer_requests.attachment_url IS 'URL of attached file (ticket, passport, etc.)';
