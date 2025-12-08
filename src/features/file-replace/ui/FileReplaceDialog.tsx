import { useState } from "react";
import { AlertCircle } from "lucide-react";

import { supabase } from "@shared/api/supabase/client";
import type { Tables } from "@shared/api/supabase/types";
import { useToast } from "@shared/hooks/use-toast";
import { getErrorMessage } from '@shared/lib/error';
import { Alert, AlertDescription } from "@shared/ui/alert";
import { Button } from "@shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@shared/ui/dialog";
import { Input } from "@shared/ui/input";
import { Label } from "@shared/ui/label";
import { Progress } from "@shared/ui/progress";

import { useFileDelete,useFileUpload } from "@/shared/hooks";
import { formatFileSize, generateUniqueFileName,validateFile } from "@/shared/lib/validation";
import type { StorageBucket } from "@/shared/types";

type UsefulFile = Tables<"useful_files">;

interface FileReplaceDialogProps {
  file: UsefulFile;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'video/mp4',
  'video/quicktime',
];

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

export function FileReplaceDialog({
  file,
  open,
  onClose,
  onSuccess,
}: FileReplaceDialogProps) {
  const [newFile, setNewFile] = useState<File | null>(null);
  const [isReplacing, setIsReplacing] = useState(false);
  const { toast } = useToast();
  const { upload, isUploading, progress, error: uploadError } = useFileUpload();
  const { deleteFile: deleteFromStorage } = useFileDelete();

  const handleReplace = async () => {
    if (!newFile) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: "Выберите новый файл",
        variant: "destructive",
      });
      return;
    }

    // Validate new file
    const validation = validateFile(newFile, {
      maxSize: MAX_FILE_SIZE,
      allowedMimeTypes: ALLOWED_MIME_TYPES,
    });

    if (!validation.valid) {
      toast({
        title: "Ошибка валидации",
        description: validation.errors.join(", "),
        variant: "destructive",
      });
      return;
    }

    setIsReplacing(true);
    try {
      // 1. Upload new file to S3 with sanitized file name
      const fileName = generateUniqueFileName(newFile.name, file.category || undefined);
      const uploadResult = await upload({
        bucket: "useful-files" as StorageBucket,
        file: newFile,
        path: fileName,
      });

      if (!uploadResult.success) {
        throw new Error(uploadResult.error || "Ошибка загрузки в S3");
      }

      // 2. Update DB metadata with new S3 key
      const { error: dbError } = await supabase
        .from("useful_files")
        .update({
          s3_key: uploadResult.s3Key!,
          file_size: uploadResult.fileSize!,
          mime_type: uploadResult.mimeType!,
          file_type: newFile.name.split(".").pop() || null,
        })
        .eq("id", file.id);

      if (dbError) throw dbError;

      // 3. Delete old file from S3
      try {
        await deleteFromStorage({
          bucket: file.s3_bucket as StorageBucket,
          path: file.s3_key,
        });
      } catch (deleteError) {
        // Log error but don't fail the whole operation
        console.error("Failed to delete old file from S3:", deleteError);
        toast({
          title: "Предупреждение",
          description: "Старый файл не был удален из хранилища",
          variant: "default",
        });
      }

      toast({
        variant: "success",
        title: "Успешно",
        description: "Файл заменен",
      });

      onSuccess();
    } catch (error) {
      const message = error instanceof Error ? getErrorMessage(error) : "Неизвестная ошибка";
      toast({
        title: "Ошибка замены файла",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsReplacing(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Заменить файл</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Текущий файл: <strong>{file.name}</strong>
              <br />
              Размер: {formatFileSize(file.file_size || 0)}
              <br />
              <span className="text-destructive">
                Внимание: старый файл будет удален без возможности восстановления
              </span>
            </AlertDescription>
          </Alert>

          <div>
            <Label>Новый файл *</Label>
            <Input
              type="file"
              onChange={(e) => setNewFile(e.target.files?.[0] || null)}
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp4,.mov"
              disabled={isReplacing}
            />
            {newFile && (
              <p className="text-sm text-muted-foreground mt-1">
                Выбран: {newFile.name} ({formatFileSize(newFile.size)})
              </p>
            )}
          </div>

          {/* Progress bar */}
          {isUploading && progress && (
            <div className="space-y-2">
              <Progress value={progress.percentage} />
              <p className="text-sm text-muted-foreground text-center">
                Загрузка: {progress.percentage.toFixed(0)}%
              </p>
            </div>
          )}

          {/* Upload error */}
          {uploadError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{uploadError}</AlertDescription>
            </Alert>
          )}

          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              className="flex-1"
              onClick={onClose}
              disabled={isReplacing}
            >
              Отмена
            </Button>
            <Button
              className="flex-1 bg-primary hover:bg-primary/90 text-white"
              onClick={handleReplace}
              disabled={!newFile || isReplacing}
            >
              {isReplacing ? "Замена..." : "Заменить файл"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
