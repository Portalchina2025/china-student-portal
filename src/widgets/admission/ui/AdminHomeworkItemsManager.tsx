import { useState } from 'react';
import { ArrowDown, ArrowUp, CheckSquare, Edit2, Plus, Trash2 } from 'lucide-react';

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

  const moveItem = (index: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= items.length) return;

    const reordered = items.map((item, i) => {
      if (i === index) return { id: item.id, order_num: items[newIndex].order_num };
      if (i === newIndex) return { id: item.id, order_num: items[index].order_num };
      return { id: item.id, order_num: item.order_num };
    });

    onReorder(reordered);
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
          <div className="space-y-2">
            {items.map((item, index) => (
              <div
                key={item.id}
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
                    disabled={index === items.length - 1 || isLoading}
                  >
                    <ArrowDown className="h-3 w-3" />
                  </Button>
                </div>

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
                    onClick={() => openEditDialog(item)}
                    title="Редактировать"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                    onClick={() => handleDelete(item.id, item.name)}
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
