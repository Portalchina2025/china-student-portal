import { useState } from 'react';

import { supabase } from '@shared/api/supabase/client';
import { useToast } from '@shared/hooks/use-toast';
import { getErrorMessage } from '@shared/lib/error';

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
    } catch (error) {
      toast({
        title: 'Ошибка',
        description: getErrorMessage(error),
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

      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}/${documentType}-${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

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
    } catch (error) {
      toast({
        title: 'Ошибка загрузки',
        description: getErrorMessage(error),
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
        .createSignedUrl(document.s3_key, 300);

      if (error) throw error;

      if (data?.signedUrl) {

        window.open(data.signedUrl, '_blank');
      } else {
        throw new Error('Не удалось получить ссылку на документ');
      }
    } catch (error) {
      toast({
        title: 'Ошибка открытия',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    }
  };

  const deleteDocument = async (documentId: string, s3Key: string, silent: boolean = false) => {
    try {

      const { error: storageError } = await supabase.storage
        .from('documents')
        .remove([s3Key]);

      if (storageError) throw storageError;

      const { error: dbError } = await supabase
        .from('documents')
        .delete()
        .eq('id', documentId);

      if (dbError) throw dbError;

      if (!silent) {
        toast({
          title: 'Успешно',
          description: 'Документ удален',
        });
      }

      await fetchDocuments();
    } catch (error) {
      if (!silent) {
        toast({
          title: 'Ошибка удаления',
          description: getErrorMessage(error),
          variant: 'destructive',
        });
      }
      throw error; // Re-throw for batch operations to handle
    }
  };

  const downloadAllAsZip = async (docs: StudentDocument[], archiveName: string) => {
    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      
      // Скачиваем все файлы и добавляем в архив
      const downloadPromises = docs.map(async (doc) => {
        const { data, error } = await supabase.storage
          .from(doc.s3_bucket)
          .download(doc.s3_key);
        
        if (error) throw error;
        if (!data) throw new Error(`Не удалось скачать файл ${doc.name}`);
        
        // Получаем расширение из s3_key
        const ext = doc.s3_key.split('.').pop() || '';
        const fileName = `${doc.name}.${ext}`;
        
        zip.file(fileName, data);
      });
      
      await Promise.all(downloadPromises);
      
      // Генерируем архив
      const content = await zip.generateAsync({ type: 'blob' });
      
      // Скачиваем архив
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${archiveName}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: 'Успешно',
        description: `Архив с ${docs.length} документами скачан`,
      });
    } catch (error) {
      toast({
        title: 'Ошибка скачивания',
        description: getErrorMessage(error),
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
    downloadAllAsZip,
  };
}
