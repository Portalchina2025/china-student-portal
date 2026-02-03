import { FC, useRef } from 'react';
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Download,
  Loader2,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';

import { cn } from '@shared/lib/utils';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/ui/card';
import type {
  AdmissionHomeworkItem,
  HomeworkStatus,
  StudentHomeworkSubmission,
} from '@entities/admission';
import {
  getHomeworkStatusInfo,
  useDeleteHomework,
  useDownloadHomework,
  useUploadHomework,
} from '@entities/admission';

interface HomeworkSectionProps {
  homeworkItems: AdmissionHomeworkItem[];
  submissions: StudentHomeworkSubmission[];
  studentId?: string;
  isAdminView?: boolean;
  lessonDescription?: string;
}

const HomeworkSection: FC<HomeworkSectionProps> = ({
  homeworkItems,
  submissions,
  studentId,
  isAdminView = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadHomework = useUploadHomework();
  const deleteHomework = useDeleteHomework();
  const downloadHomework = useDownloadHomework();

  const currentUploadItemId = useRef<string | null>(null);

  if (homeworkItems.length === 0) {
    return null;
  }

  const getSubmission = (itemId: string): StudentHomeworkSubmission | undefined => {
    return submissions.find((s) => s.homework_item_id === itemId);
  };

  const getStatusIcon = (status: HomeworkStatus) => {
    switch (status) {
      case 'not_uploaded':
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
      case 'pending_review':
        return <Clock className="h-4 w-4 text-orange-500" />;
      case 'needs_revision':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'approved':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
    }
  };

  const handleFileSelect = (itemId: string) => {
    currentUploadItemId.current = itemId;
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && currentUploadItemId.current) {
      uploadHomework.mutate({
        homeworkItemId: currentUploadItemId.current,
        file,
        studentId,
      });
    }
    // Сбрасываем input для повторного выбора того же файла
    event.target.value = '';
    currentUploadItemId.current = null;
  };

  const canEdit = (submission: StudentHomeworkSubmission | undefined): boolean => {
    if (isAdminView) return false;
    if (!submission) return true;
    return submission.status === 'not_uploaded' || submission.status === 'needs_revision';
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Upload className="h-5 w-5 text-accent" />
          Домашнее задание
        </CardTitle>
      </CardHeader>
      <CardContent>
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          onChange={handleFileChange}
          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.zip,.rar"
        />

        <div className="space-y-3">
          {homeworkItems.map((item) => {
            const submission = getSubmission(item.id);
            const status = submission?.status || 'not_uploaded';
            const statusInfo = getHomeworkStatusInfo(status);
            const isUploading =
              uploadHomework.isPending &&
              currentUploadItemId.current === item.id;
            const isDeleting =
              deleteHomework.isPending &&
              deleteHomework.variables?.submission?.homework_item_id === item.id;
            const isDownloading =
              downloadHomework.isPending &&
              downloadHomework.variables?.key === submission?.s3_key;

            return (
              <div
                key={item.id}
                className={cn(
                  'p-4 rounded-lg border',
                  statusInfo.borderColor,
                  statusInfo.bgColor
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    {getStatusIcon(status)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium">{item.name}</p>
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-xs',
                            statusInfo.color,
                            statusInfo.borderColor
                          )}
                        >
                          {statusInfo.label}
                        </Badge>
                      </div>
                      {item.description && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {item.description}
                        </p>
                      )}
                      {submission?.file_name && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Файл: {submission.file_name}
                        </p>
                      )}
                      {submission?.admin_comment && (
                        <div className="mt-2 p-2 bg-white/50 rounded border border-current/20">
                          <p className="text-xs font-medium">Комментарий:</p>
                          <p className="text-xs text-muted-foreground">
                            {submission.admin_comment}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    {/* Кнопка скачивания если файл загружен */}
                    {submission?.s3_key && submission?.s3_bucket && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          downloadHomework.mutate({
                            bucket: submission.s3_bucket!,
                            key: submission.s3_key!,
                          })
                        }
                        disabled={isDownloading}
                        title="Скачать файл"
                      >
                        {isDownloading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                      </Button>
                    )}

                    {/* Кнопка удаления если можно редактировать */}
                    {canEdit(submission) && submission?.s3_key && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          deleteHomework.mutate({
                            submission,
                            studentId,
                          })
                        }
                        disabled={isDeleting}
                        title="Удалить файл"
                        className="text-destructive hover:text-destructive"
                      >
                        {isDeleting ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    )}

                    {/* Кнопка загрузки */}
                    {canEdit(submission) && (
                      <Button
                        variant={submission?.s3_key ? 'outline' : 'default'}
                        size="sm"
                        onClick={() => handleFileSelect(item.id)}
                        disabled={isUploading}
                      >
                        {isUploading ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                            Загрузка...
                          </>
                        ) : (
                          <>
                            <Upload className="h-4 w-4 mr-1" />
                            {submission?.s3_key ? 'Заменить' : 'Загрузить'}
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Подсказка про форматы файлов */}
        {!isAdminView && (
          <p className="text-xs text-muted-foreground mt-4 pt-4 border-t">
            Допустимые форматы файлов: PDF, DOCX, JPG, PNG. Максимальный размер — 50 МБ.
          </p>
        )}
      </CardContent>
    </Card>
  );
};

export { HomeworkSection };
