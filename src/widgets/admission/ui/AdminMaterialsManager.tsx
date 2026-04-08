import { FC, useRef, useState } from 'react';
import {
  Download,
  Edit2,
  File,
  FileText,
  GripVertical,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';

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
  onUpdate: (id: string, data: { name?: string; description?: string; material_type?: MaterialType }) => void;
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

interface SortableMaterialItemProps {
  material: AdmissionMaterial;
  onEdit: (material: AdmissionMaterial) => void;
  onDelete: (id: string, name: string) => void;
  onDownload: (bucket: string, key: string) => void;
  isLoading?: boolean;
  formatFileSize: (bytes: number | null) => string;
}

const SortableMaterialItem: FC<SortableMaterialItemProps> = ({
  material,
  onEdit,
  onDelete,
  onDownload,
  isLoading,
  formatFileSize,
}) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useSortable({
    id: material.id,
    transition: null,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    opacity: isDragging ? 0.85 : 1,
    ...(isDragging && { minHeight: 56, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }),
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-3 p-3 rounded-lg border bg-card/50 hover:bg-card transition-colors"
    >
      <button
        type="button"
        className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground touch-none"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-4 w-4" />
      </button>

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
          className="h-8 w-8 p-0"
          onClick={() => onEdit(material)}
          title="Редактировать"
        >
          <Edit2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
          onClick={() => onDelete(material.id, material.name)}
          disabled={isLoading}
          title="Удалить"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export function AdminMaterialsManager({
  materials,
  lessonId,
  onUpload,
  onUpdate,
  onDelete,
  onDownload,
  onReorder,
  isLoading,
}: AdminMaterialsManagerProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<AdmissionMaterial | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    material_type: 'instruction' as MaterialType,
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  );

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
    setIsAddDialogOpen(false);
    resetForm();
  };

  const handleEditSave = () => {
    if (!editingMaterial || !formData.name.trim()) return;
    onUpdate(editingMaterial.id, {
      name: formData.name,
      description: formData.description,
      material_type: formData.material_type,
    });
    setEditingMaterial(null);
    resetForm();
  };

  const openEditDialog = (material: AdmissionMaterial) => {
    setEditingMaterial(material);
    setFormData({
      name: material.name,
      description: material.description || '',
      material_type: material.material_type as MaterialType,
    });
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

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = materials.findIndex((m) => m.id === active.id);
    const newIndex = materials.findIndex((m) => m.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = [...materials];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);

    onReorder(reordered.map((m, i) => ({ id: m.id, order_num: i })));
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
          <Button size="sm" onClick={() => setIsAddDialogOpen(true)}>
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
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={materials.map((m) => m.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2">
                {materials.map((material) => (
                  <SortableMaterialItem
                    key={material.id}
                    material={material}
                    onEdit={openEditDialog}
                    onDelete={handleDelete}
                    onDownload={onDownload}
                    isLoading={isLoading}
                    formatFileSize={formatFileSize}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </CardContent>

      {/* Диалог добавления материала */}
      <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
        setIsAddDialogOpen(open);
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
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Отмена
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Диалог редактирования материала */}
      <Dialog open={!!editingMaterial} onOpenChange={(open) => {
        if (!open) {
          setEditingMaterial(null);
          resetForm();
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Редактировать материал</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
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
                onClick={handleEditSave}
                disabled={!formData.name.trim() || isLoading}
              >
                Сохранить
              </Button>
              <Button variant="outline" onClick={() => {
                setEditingMaterial(null);
                resetForm();
              }}>
                Отмена
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
