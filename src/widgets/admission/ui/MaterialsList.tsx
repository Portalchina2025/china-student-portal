import { FC, useState } from 'react';
import { Check, Copy, Download, File, FileText, Loader2 } from 'lucide-react';

import { supabase } from '@shared/api/supabase/client';
import { useToast } from '@shared/hooks/use-toast';
import { Button } from '@shared/ui/button';
import type { AdmissionMaterial } from '@entities/admission';
import { getMaterialTypeLabel, useDownloadMaterial } from '@entities/admission';

interface MaterialsListProps {
  materials: AdmissionMaterial[];
}

const MaterialsList: FC<MaterialsListProps> = ({ materials }) => {
  const downloadMaterial = useDownloadMaterial();
  const { toast } = useToast();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyLink = async (material: AdmissionMaterial) => {
    try {
      const { data, error } = await supabase.storage
        .from(material.s3_bucket)
        .createSignedUrl(material.s3_key, 86400);
      if (error) throw error;
      if (!data?.signedUrl) throw new Error('Не удалось получить ссылку');
      await navigator.clipboard.writeText(data.signedUrl);
      setCopiedId(material.id);
      setTimeout(() => setCopiedId(null), 2000);
      toast({ title: 'Ссылка скопирована', description: 'Ссылка действительна 24 часа' });
    } catch {
      toast({ title: 'Ошибка', description: 'Не удалось скопировать ссылку', variant: 'destructive' });
    }
  };

  if (materials.length === 0) return null;

  const formatFileSize = (bytes: number | null): string => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (mimeType: string | null) => {
    if (mimeType?.includes('pdf')) return FileText;
    return File;
  };

  return (
    <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b flex items-center gap-2">
        <FileText className="h-5 w-5 text-accent" />
        <h3 className="text-base font-semibold">Материалы урока</h3>
      </div>
      <div className="p-4 space-y-2">
        {materials.map((material) => {
          const FileIcon = getFileIcon(material.mime_type);
          const isDownloading =
            downloadMaterial.isPending &&
            downloadMaterial.variables?.key === material.s3_key;

          return (
            <div
              key={material.id}
              className="flex items-center justify-between p-3 rounded-xl bg-muted/40 hover:bg-muted/60 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                  <FileIcon className="h-4 w-4 text-accent" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{material.name}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{getMaterialTypeLabel(material.material_type)}</span>
                    {material.file_size && (
                      <>
                        <span>·</span>
                        <span>{formatFileSize(material.file_size)}</span>
                      </>
                    )}
                  </div>
                  {material.description && (
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                      {material.description}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1 ml-3 flex-shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={() => handleCopyLink(material)}
                  title="Копировать ссылку"
                >
                  {copiedId === material.id ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8"
                  onClick={() =>
                    downloadMaterial.mutate({ bucket: material.s3_bucket, key: material.s3_key })
                  }
                  disabled={isDownloading}
                >
                  {isDownloading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <Download className="h-4 w-4 mr-1" />
                      Скачать
                    </>
                  )}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export { MaterialsList };
