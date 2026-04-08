import { FC, useState } from 'react';
import { CheckSquare, Edit2, GripVertical, Plus, Trash2 } from 'lucide-react';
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

import type { AdmissionHomeworkItem } from '@entities/admission';

interface AdminHomeworkItemsManagerProps {
  items: AdmissionHomeworkItem[];
  lessonId: string;
  onCreate: (data: { lesson_id: string; name: string; description: string }) => void;
  onUpdate: (id: string, data: { name?: string; description?: string }) => void;
  onDelete: (id: string) => void;
  onReorder: (items: Array<{ id: string; order_num: number }>) => void;
  isLoading?: boolean;
}

interface SortableHomeworkItemProps {
  item: AdmissionHomeworkItem;
  index: number;
  onEdit: (item: AdmissionHomeworkItem) => void;
  onDelete: (id: string, name: string) => void;
  isLoading?: boolean;
}

const SortableHomeworkItem: FC<SortableHomeworkItemProps> = ({
  item,
  index,
  onEdit,
  onDelete,
  isLoading,
}) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useSortable({
    id: item.id,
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

      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium text-primary flex-shrink-0">
        {index + 1}
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-medium">{item.name}</p>
        {item.description && (
          <p className="text-sm text-muted-foreground truncate">{item.description}</p>
        )}
      </div>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          onClick={() => onEdit(item)}
          title="Редактировать"
        >
          <Edit2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 text-destructive hover:text-destructive"
          onClick={() => onDelete(item.id, item.name)}
          disabled={isLoading}
          title="Удалить"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export function AdminHomeworkItemsManager({
  items,
  lessonId,
  onCreate,
  onUpdate,
  onDelete,
  onReorder,
  isLoading,
}: AdminHomeworkItemsManagerProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AdmissionHomeworkItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor)
  );

  const openCreateDialog = () => {
    setEditingItem(null);
    setFormData({ name: '', description: '' });
    setIsDialogOpen(true);
  };

  const openEditDialog = (item: AdmissionHomeworkItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description || '',
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!formData.name.trim()) return;

    if (editingItem) {
      onUpdate(editingItem.id, formData);
    } else {
      onCreate({
        lesson_id: lessonId,
        ...formData,
      });
    }

    setIsDialogOpen(false);
    setFormData({ name: '', description: '' });
    setEditingItem(null);
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Удалить пункт ДЗ "${name}"?`)) {
      onDelete(id);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = [...items];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);

    onReorder(reordered.map((item, i) => ({ id: item.id, order_num: i })));
  };

  return (
    <Card className={EDIT_DIALOG_STYLES.card}>
      <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
        <div className="flex items-center justify-between">
          <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
            <CheckSquare className={EDIT_DIALOG_STYLES.icon} />
            <span>Пункты домашнего задания</span>
            <Badge variant="secondary" className="ml-2">
              {items.length}
            </Badge>
          </CardTitle>
          <Button size="sm" onClick={openCreateDialog}>
            <Plus className="h-4 w-4 mr-1" />
            Добавить
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <CheckSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>Пункты ДЗ не добавлены</p>
            <p className="text-sm">Добавьте задания для студентов</p>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={handleDragEnd}
          >
            <SortableContext items={items.map((item) => item.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2">
                {items.map((item, index) => (
                  <SortableHomeworkItem
                    key={item.id}
                    item={item}
                    index={index}
                    onEdit={openEditDialog}
                    onDelete={handleDelete}
                    isLoading={isLoading}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </CardContent>

      {/* Диалог создания/редактирования */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingItem ? 'Редактировать пункт ДЗ' : 'Добавить пункт ДЗ'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
              <Label className={EDIT_DIALOG_STYLES.label}>Название *</Label>
              <Input
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Что должен загрузить студент"
                className={EDIT_DIALOG_STYLES.input}
              />
              <p className="text-xs text-muted-foreground">
                Например: "Скан паспорта", "Заполненная анкета"
              </p>
            </div>

            <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
              <Label className={EDIT_DIALOG_STYLES.label}>Описание / Требования</Label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Подробное описание требований к загружаемому документу..."
                className={EDIT_DIALOG_STYLES.textarea}
              />
            </div>

            <div className="flex gap-2 pt-2">
              <Button
                className="flex-1"
                onClick={handleSubmit}
                disabled={!formData.name.trim() || isLoading}
              >
                {editingItem ? 'Сохранить' : 'Добавить'}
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
