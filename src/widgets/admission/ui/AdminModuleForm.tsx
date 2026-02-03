import { useEffect, useState } from 'react';
import { BookOpen, Eye, EyeOff, Trash2 } from 'lucide-react';

import { EDIT_DIALOG_STYLES } from '@shared/styles/editDialogStyles';
import { Button } from '@shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/ui/card';
import { Input } from '@shared/ui/input';
import { Label } from '@shared/ui/label';

import type { AdmissionModule } from '@entities/admission';

interface AdminModuleFormProps {
  module: AdmissionModule | null;
  onSave: (data: Pick<AdmissionModule, 'name' | 'description' | 'goal'>) => void;
  onToggleVisibility: (id: string, isVisible: boolean) => void;
  onDelete: (id: string) => void;
  isLoading?: boolean;
}

export function AdminModuleForm({
  module,
  onSave,
  onToggleVisibility,
  onDelete,
  isLoading,
}: AdminModuleFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    goal: '',
  });

  useEffect(() => {
    if (module) {
      setFormData({
        name: module.name || '',
        description: module.description || '',
        goal: module.goal || '',
      });
    } else {
      setFormData({
        name: '',
        description: '',
        goal: '',
      });
    }
  }, [module]);

  const handleSubmit = () => {
    if (!formData.name.trim()) return;
    onSave(formData);
  };

  const handleDelete = () => {
    if (!module) return;
    if (confirm('Удалить модуль? Все уроки внутри модуля также будут удалены.')) {
      onDelete(module.id);
    }
  };

  return (
    <Card className={EDIT_DIALOG_STYLES.card}>
      <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
        <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
          <BookOpen className={EDIT_DIALOG_STYLES.icon} />
          <span>{module ? 'Редактирование модуля' : 'Новый модуль'}</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className={EDIT_DIALOG_STYLES.verticalStack}>
          <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
            <Label className={EDIT_DIALOG_STYLES.label}>Название модуля *</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Например: Модуль 1. Подготовка документов"
              className={EDIT_DIALOG_STYLES.input}
            />
          </div>

          <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
            <Label className={EDIT_DIALOG_STYLES.label}>Описание</Label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Краткое описание модуля..."
              className={EDIT_DIALOG_STYLES.textarea}
            />
          </div>

          <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
            <Label className={EDIT_DIALOG_STYLES.label}>Цель модуля</Label>
            <textarea
              value={formData.goal}
              onChange={(e) => setFormData({ ...formData, goal: e.target.value })}
              placeholder="Что студент научится делать после прохождения модуля..."
              className={EDIT_DIALOG_STYLES.textarea}
            />
          </div>

          {module && (
            <div className={EDIT_DIALOG_STYLES.toggleContainer}>
              <span className={EDIT_DIALOG_STYLES.toggleLabel}>
                {module.is_visible ? (
                  <span className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-green-600" />
                    Модуль виден студентам
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <EyeOff className="h-4 w-4 text-gray-400" />
                    Модуль скрыт от студентов
                  </span>
                )}
              </span>
              <label className={EDIT_DIALOG_STYLES.toggleSwitch}>
                <input
                  type="checkbox"
                  checked={module.is_visible}
                  onChange={(e) => onToggleVisibility(module.id, e.target.checked)}
                  className={EDIT_DIALOG_STYLES.toggleInput}
                />
                <div className={EDIT_DIALOG_STYLES.toggleVisual}></div>
              </label>
            </div>
          )}

          <div className={EDIT_DIALOG_STYLES.actionButtons}>
            <Button
              className={EDIT_DIALOG_STYLES.primaryButton}
              onClick={handleSubmit}
              disabled={!formData.name.trim() || isLoading}
            >
              {module ? 'Сохранить изменения' : 'Создать модуль'}
            </Button>
            {module && (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={isLoading}
                title="Удалить модуль"
              >
                <Trash2 className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
