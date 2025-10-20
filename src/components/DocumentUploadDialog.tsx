import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Upload } from "lucide-react";

interface DocumentUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpload: (file: File, type: string, name: string) => Promise<void>;
  uploading: boolean;
  preselectedType?: string; // Предустановленный тип документа
}

const DOCUMENT_TYPES = [
  { value: "passport", label: "Загран. паспорт" },
  { value: "certificate", label: "Аттестат" },
  { value: "study_reference", label: "Справка об обучении" },
  { value: "criminal_record", label: "Справка о несудимости" },
  { value: "photo", label: "Фотография 3х4" },
  { value: "medical", label: "Медицинская справка" },
  { value: "language_cert", label: "Сертификат о владении языком" },
  { value: "recommendation", label: "Рекомендательные письма" },
  { value: "motivation_letter", label: "Мотивационное письмо" },
  { value: "portfolio", label: "Портфолио" },
  { value: "other", label: "Другое" },
];

export function DocumentUploadDialog({
  open,
  onOpenChange,
  onUpload,
  uploading,
  preselectedType,
}: DocumentUploadDialogProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [documentType, setDocumentType] = useState(preselectedType || "");
  const [documentName, setDocumentName] = useState("");
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });

  // Update documentType when preselectedType changes or dialog opens
  useEffect(() => {
    if (open && preselectedType) {
      setDocumentType(preselectedType);
    }
  }, [open, preselectedType]);

  const handleSubmit = async () => {
    if (files.length === 0 || !documentType) return;
    // Для типа "other" название обязательно
    if (documentType === "other" && !documentName) return;

    // Загружаем все файлы по очереди
    setUploadProgress({ current: 0, total: files.length });

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      // Если название не указано, используем оригинальное имя файла
      const finalName = documentName || file.name;
      console.log('Uploading file:', { fileName: file.name, documentName, finalName, documentType });
      await onUpload(file, documentType, finalName);
      setUploadProgress({ current: i + 1, total: files.length });
    }

    // Reset form
    setFiles([]);
    setDocumentType(preselectedType || "");
    setDocumentName("");
    setUploadProgress({ current: 0, total: 0 });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Загрузить документ</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {/* Поле названия показываем только для типа "other" */}
          {documentType === "other" && (
            <div>
              <Label>Название документа *</Label>
              <Input
                value={documentName}
                onChange={(e) => setDocumentName(e.target.value)}
                placeholder="Введите название документа"
              />
            </div>
          )}

          <div>
            <Label>Файлы *</Label>
            <Input
              type="file"
              multiple
              onChange={(e) => setFiles(Array.from(e.target.files || []))}
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
            />
            {files.length > 0 && (
              <div className="mt-2 space-y-1">
                {files.map((file, idx) => (
                  <p key={idx} className="text-sm text-muted-foreground">
                    {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                  </p>
                ))}
                <p className="text-sm font-medium text-foreground mt-2">
                  Всего файлов: {files.length}
                </p>
              </div>
            )}
          </div>

          {uploading && uploadProgress.total > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Загрузка файлов...</span>
                <span className="font-medium">{uploadProgress.current} / {uploadProgress.total}</span>
              </div>
              <div className="w-full bg-secondary rounded-full h-2">
                <div
                  className="bg-accent h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
                />
              </div>
            </div>
          )}

          <Button
            onClick={handleSubmit}
            disabled={
              files.length === 0 ||
              !documentType ||
              (documentType === "other" && !documentName) ||
              uploading
            }
            className="w-full bg-primary hover:bg-primary/90 text-white"
          >
            <Upload className="h-4 w-4 mr-2" />
            {uploading
              ? `Загрузка ${uploadProgress.current}/${uploadProgress.total}...`
              : `Загрузить ${files.length > 0 ? `(${files.length})` : 'документы'}`
            }
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
