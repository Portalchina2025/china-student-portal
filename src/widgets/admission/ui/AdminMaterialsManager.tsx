import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  File,
  FileText,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';

import { EDIT_DIALOG_STYLES } from '@shared/styles/editDialogStyles';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@shared/ui/dialog';
import { Input } from '@shared/ui/input';
import { Label } from '@shared/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@shared/ui/select';

import { getMaterialTypeLabel, type AdmissionMaterial } from '@entities/admission';

type MaterialType = 'instruction' | 'template' | 'example' | 'other';

interface AdminMaterialsManagerProps {
  materials: AdmissionMaterial[];
  lessonId: string;
  onUpload: (file: File, data: { name: string; description: string; material_type: MaterialType }) => void;
  onDelete: (id: string) => void;
  onDownload: (bucket: string, key: string) => void;
  onReorder: (materials: Array<{ id: string; order_num: number }>) => void;
  isLoading?: boolean;
}

const materialTypeColors: Record<MaterialType, string> = {
  instruction: 'bg-blue-100 text-blue-800',
  template: 'bg-green-100 text-green-800',
  example: 'bg-purple-100 text-purple-800',
  other: 'bg-gray-100 text-gray-800',
};

export function AdminMaterialsManager({
  materials,
  lessonId,
  onUpload,
  onDelete,
  onDownload,
  onReorder,
  isLoading,
}: AdminMaterialsManagerProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    material_type: 'instruction' as MaterialType,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (!formData.name) {
        setFormData({ ...formData, name: file.name.replace(/\.[^/.]+$/, '') });
      }
    }
  };

  const handleUpload = () => {
    if (!selectedFile || !formData.name.trim()) return;
    onUpload(selectedFile, formData);
    setIsDialogOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setSelectedFile(null);
    setFormData({
      name: '',
      description: '',
      material_type: 'instruction',
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Удалить материал "${name}"?`)) {
      onDelete(id);
    }
  };

  const moveItem = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= materials.length) return;

    const reordered = materials.map((m, i) => {
      if (i === index) return { id: m.id, order_num: materials[newIndex].order_num };
      if (i === newIndex) return { id: m.id, order_num: materials[index].order_num };
      return { id: m.id, order_num: m.order_num };
    });

    onReorder(reordered);
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <Card className={EDIT_DIALOG_STYLES.card}>
      <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
        <div className="flex items-center justify-between">
          <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
            <FileText className={EDIT_DIALOG_STYLES.icon} />
            <span>Материалы урока</span>
            <Badge variant="secondary" className="ml-2">
              {materials.length}
            </Badge>
          </CardTitle>
          <Button size="sm" onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-1" />
            Добавить
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {materials.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <File className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>Материалы не добавлены</p>
            <p className="text-sm">Нажмите "Добавить" чтобы загрузить файлы</p>
          </div>
        ) : (
          <div className="space-y-2">
            {materials.map((material, index) => (
              <div
                key={material.id}
                className="flex items-center gap-3 p-3 rounded-lg border bg-card/50 hover:bg-card transition-colors"
              >
                <div className="flex flex-col gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={() => moveItem(index, 'up')}
                    disabled={index === 0 || isLoading}
                  >
                    <ArrowUp className="h-3 w-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0"
                    onClick={() => moveItem(index, 'down')}
                    disabled={index === materials.length - 1 || isLoading}
                  >
                    <ArrowDown className="h-3 w-3" />
                  </Button>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium truncate">{material.name}</span>
                    <Badge className={materialTypeColors[material.material_type]}>
                      {getMaterialTypeLabel(material.material_type)}
                    </Badge>
                  </div>
                  {material.description && (
                    <p className="text-sm text-muted-foreground truncate">{material.description}</p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(material.file_size)}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => onDownload(material.s3_bucket, material.s3_key)}
                    title="Скачать"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                    onClick={() => handleDelete(material.id, material.name)}
                    disabled={isLoading}
                    title="Удалить"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* Диалог добавления материала */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => {
        setIsDialogOpen(open);
        if (!open) resetForm();
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Добавить материал</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
              <Label className={EDIT_DIALOG_STYLES.label}>Файл *</Label>
              <div
                className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                {selectedFile ? (
                  <div>
                    <File className="h-8 w-8 mx-auto mb-2 text-primary" />
                    <p className="font-medium">{selectedFile.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {formatFileSize(selectedFile.size)}
                    </p>
                  </div>
                ) : (
                  <div>
                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-muted-foreground">Нажмите для выбора файла</p>
                    <p className="text-xs text-muted-foreground">PDF, DOC, DOCX, XLS, XLSX, JPG, PNG</p>
                  </div>
                )}
              </div>
            </div>

            <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
              <Label className={EDIT_DIALOG_STYLES.label}>Название *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Название материала"
                className={EDIT_DIALOG_STYLES.input}
              />
            </div>

            <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
              <Label className={EDIT_DIALOG_STYLES.label}>Тип материала</Label>
              <Select
                value={formData.material_type}
                onValueChange={(value: MaterialType) =>
                  setFormData({ ...formData, material_type: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="instruction">Инструкция</SelectItem>
                  <SelectItem value="template">Шаблон</SelectItem>
                  <SelectItem value="example">Пример</SelectItem>
                  <SelectItem value="other">Другое</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
              <Label className={EDIT_DIALOG_STYLES.label}>Описание</Label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Краткое описание материала..."
                className={EDIT_DIALOG_STYLES.textarea}
                style={{ minHeight: '80px' }}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                className="flex-1"
                onClick={handleUpload}
                disabled={!selectedFile || !formData.name.trim() || isLoading}
              >
                <Upload className="h-4 w-4 mr-2" />
                Загрузить
              </Button>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                Отмена
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
