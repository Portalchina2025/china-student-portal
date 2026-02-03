import { FC } from 'react';
import { Download, File, FileText, Loader2 } from 'lucide-react';

import { cn } from '@shared/lib/utils';
import { Button } from '@shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/ui/card';
import type { AdmissionMaterial } from '@entities/admission';
import { getMaterialTypeLabel, useDownloadMaterial } from '@entities/admission';

interface MaterialsListProps {
  materials: AdmissionMaterial[];
}

const MaterialsList: FC<MaterialsListProps> = ({ materials }) => {
  const downloadMaterial = useDownloadMaterial();

  if (materials.length === 0) {
    return null;
  }

  const formatFileSize = (bytes: number | null): string => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (mimeType: string | null) => {
    if (!mimeType) return File;
    if (mimeType.includes('pdf')) return FileText;
    return File;
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <FileText className="h-5 w-5 text-accent" />
          Материалы урока
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {materials.map((material) => {
            const FileIcon = getFileIcon(material.mime_type);
            const isDownloading =
              downloadMaterial.isPending &&
              downloadMaterial.variables?.key === material.s3_key;

            return (
              <div
                key={material.id}
                className="flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                    <FileIcon className="h-5 w-5 text-accent" />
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
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {material.description}
                      </p>
                    )}
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    downloadMaterial.mutate({
                      bucket: material.s3_bucket,
                      key: material.s3_key,
                    })
                  }
                  disabled={isDownloading}
                  className="ml-3 flex-shrink-0"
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
            );
          })}
        </div>

        {/* Легенда статусов */}
        <div className="flex items-center gap-4 mt-4 pt-4 border-t text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-gray-400" />
            <span>Не загружено</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-orange-500" />
            <span>На проверке</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500" />
            <span>На доработке</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            <span>Утверждено</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export { MaterialsList };
