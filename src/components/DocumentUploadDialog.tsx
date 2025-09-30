import { useState } from "react";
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
}

const DOCUMENT_TYPES = [
  { value: "passport", label: "Паспорт" },
  { value: "certificate", label: "Аттестат" },
  { value: "diploma", label: "Диплом" },
  { value: "transcript", label: "Транскрипт" },
  { value: "language_cert", label: "Сертификат о знании языка" },
  { value: "photo", label: "Фотография" },
  { value: "medical", label: "Медицинская справка" },
  { value: "other", label: "Другое" },
];

export function DocumentUploadDialog({
  open,
  onOpenChange,
  onUpload,
  uploading,
}: DocumentUploadDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState("");
  const [documentName, setDocumentName] = useState("");

  const handleSubmit = async () => {
    if (!file || !documentType || !documentName) return;

    await onUpload(file, documentType, documentName);
    
    // Reset form
    setFile(null);
    setDocumentType("");
    setDocumentName("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Загрузить документ</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Тип документа *</Label>
            <Select value={documentType} onValueChange={setDocumentType}>
              <SelectTrigger>
                <SelectValue placeholder="Выберите тип" />
              </SelectTrigger>
              <SelectContent>
                {DOCUMENT_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Название документа *</Label>
            <Input
              value={documentName}
              onChange={(e) => setDocumentName(e.target.value)}
              placeholder="Например: Паспорт Иванова И.И."
            />
          </div>

          <div>
            <Label>Файл *</Label>
            <Input
              type="file"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
            />
            {file && (
              <p className="text-sm text-muted-foreground mt-1">
                Выбран: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
              </p>
            )}
          </div>

          <Button
            onClick={handleSubmit}
            disabled={!file || !documentType || !documentName || uploading}
            className="w-full"
          >
            <Upload className="h-4 w-4 mr-2" />
            {uploading ? "Загрузка..." : "Загрузить документ"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
