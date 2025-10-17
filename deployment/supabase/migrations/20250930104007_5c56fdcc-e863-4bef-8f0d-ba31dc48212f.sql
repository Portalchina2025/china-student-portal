-- Create storage buckets for documents
INSERT INTO storage.buckets (id, name, public) 
VALUES 
  ('documents', 'documents', false),
  ('useful-files', 'useful-files', true)
ON CONFLICT (id) DO NOTHING;

-- RLS policies for documents bucket
CREATE POLICY "Users can upload their own documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'documents' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view their own documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents' AND
  auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Admins can view all documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'documents' AND
  is_admin(auth.uid())
);

CREATE POLICY "Admins can delete documents"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'documents' AND
  is_admin(auth.uid())
);

-- RLS policies for useful-files bucket (public read, admin write)
CREATE POLICY "Everyone can view useful files"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'useful-files');

CREATE POLICY "Admins can upload useful files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'useful-files' AND
  is_admin(auth.uid())
);

CREATE POLICY "Admins can update useful files"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'useful-files' AND
  is_admin(auth.uid())
);

CREATE POLICY "Admins can delete useful files"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'useful-files' AND
  is_admin(auth.uid())
);