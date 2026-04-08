-- Allow students to insert documents for themselves
CREATE POLICY "Students can insert own documents" ON documents
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Allow students to delete documents they uploaded
CREATE POLICY "Students can delete own uploaded documents" ON documents
  FOR DELETE
  USING (auth.uid() = uploaded_by);

-- Allow students to delete their own files from storage
CREATE POLICY "Students can delete own documents from storage" ON storage.objects
  FOR DELETE
  USING (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);
