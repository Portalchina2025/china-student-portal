import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface StudentDocument {
  id: string;
  name: string;
  document_type: string;
  s3_bucket: string;
  s3_key: string;
  file_size: number | null;
  mime_type: string | null;
  uploaded_at: string;
  uploaded_by: string | null;
}

export function useDocuments(userId?: string) {
  const [documents, setDocuments] = useState<StudentDocument[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const fetchDocuments = async () => {
    if (!userId) return;
    
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', userId)
        .order('uploaded_at', { ascending: false });

      if (error) throw error;
      setDocuments(data || []);
    } catch (error: any) {
      toast({
        title: 'Ошибка',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const uploadDocument = async (
    file: File,
    documentType: string,
    documentName: string
  ) => {
    if (!userId) return null;

    setUploading(true);
    try {
      // Upload to storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/${documentType}-${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      // Create document record
      const { data: user } = await supabase.auth.getUser();
      
      const { data, error: dbError } = await supabase
        .from('documents')
        .insert([{
          user_id: userId,
          name: documentName,
          document_type: documentType as any,
          s3_bucket: 'documents',
          s3_key: fileName,
          file_size: file.size,
          mime_type: file.type,
          uploaded_by: user.user?.id,
        }])
        .select()
        .single();

      if (dbError) throw dbError;

      toast({
        title: 'Успешно',
        description: 'Документ загружен',
      });

      await fetchDocuments();
      return data;
    } catch (error: any) {
      toast({
        title: 'Ошибка загрузки',
        description: error.message,
        variant: 'destructive',
      });
      return null;
    } finally {
      setUploading(false);
    }
  };

  const downloadDocument = async (document: StudentDocument) => {
    try {
      const { data, error } = await supabase.storage
        .from(document.s3_bucket)
        .download(document.s3_key);

      if (error) throw error;

      // Create download link
      const url = URL.createObjectURL(data);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = document.name;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: 'Успешно',
        description: 'Документ скачан',
      });
    } catch (error: any) {
      toast({
        title: 'Ошибка скачивания',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const deleteDocument = async (documentId: string, s3Key: string) => {
    try {
      // Delete from storage
      const { error: storageError } = await supabase.storage
        .from('documents')
        .remove([s3Key]);

      if (storageError) throw storageError;

      // Delete from database
      const { error: dbError } = await supabase
        .from('documents')
        .delete()
        .eq('id', documentId);

      if (dbError) throw dbError;

      toast({
        title: 'Успешно',
        description: 'Документ удален',
      });

      await fetchDocuments();
    } catch (error: any) {
      toast({
        title: 'Ошибка удаления',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  return {
    documents,
    loading,
    uploading,
    fetchDocuments,
    uploadDocument,
    downloadDocument,
    deleteDocument,
  };
}
