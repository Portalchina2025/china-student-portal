import { useEffect,useState } from 'react';

import { supabase } from '@shared/api/supabase/client';
import { useToast } from '@shared/hooks/use-toast';
import { getErrorMessage } from '@shared/lib/error';

export interface UsefulFile {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  file_type: string | null;
  file_size: number | null;
  s3_bucket: string;
  s3_key: string;
  downloads: number;
  is_important: boolean;
  created_at: string;
}

export function useUsefulFiles() {
  const [files, setFiles] = useState<UsefulFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const fetchFiles = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('useful_files')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFiles(data || []);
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

  useEffect(() => {
    fetchFiles();
  }, []);

  const uploadFile = async (
    file: File,
    name: string,
    description: string,
    category: string,
    isImportant: boolean
  ) => {
    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${category}/${Date.now()}-${file.name}`;

      const { error: uploadError } = await supabase.storage
        .from('useful-files')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { error: dbError } = await supabase
        .from('useful_files')
        .insert({
          name,
          description,
          category,
          file_type: fileExt,
          file_size: file.size,
          s3_bucket: 'useful-files',
          s3_key: fileName,
          is_important: isImportant,
          downloads: 0,
        });

      if (dbError) throw dbError;

      toast({
        title: 'Успешно',
        description: 'Файл загружен',
      });

      await fetchFiles();
    } catch (error) {
      toast({
        title: 'Ошибка загрузки',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  const downloadFile = async (fileData: UsefulFile) => {
    try {
      const { data, error } = await supabase.storage
        .from(fileData.s3_bucket)
        .download(fileData.s3_key);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = fileData.name;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Increment download count
      await supabase
        .from('useful_files')
        .update({ downloads: (fileData.downloads || 0) + 1 })
        .eq('id', fileData.id);

      await fetchFiles();

      toast({
        title: 'Успешно',
        description: 'Файл скачан',
      });
    } catch (error) {
      toast({
        title: 'Ошибка скачивания',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    }
  };

  const deleteFile = async (fileId: string, s3Key: string) => {
    try {
      const { error: storageError } = await supabase.storage
        .from('useful-files')
        .remove([s3Key]);

      if (storageError) throw storageError;

      const { error: dbError } = await supabase
        .from('useful_files')
        .delete()
        .eq('id', fileId);

      if (dbError) throw dbError;

      toast({
        title: 'Успешно',
        description: 'Файл удален',
      });

      await fetchFiles();
    } catch (error) {
      toast({
        title: 'Ошибка удаления',
        description: getErrorMessage(error),
        variant: 'destructive',
      });
    }
  };

  return {
    files,
    loading,
    uploading,
    fetchFiles,
    uploadFile,
    downloadFile,
    deleteFile,
  };
}
