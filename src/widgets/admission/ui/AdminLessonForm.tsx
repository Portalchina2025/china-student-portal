import { useEffect, useState } from 'react';
import { Clock, Eye, EyeOff, PlayCircle, Trash2, Video } from 'lucide-react';

import { EDIT_DIALOG_STYLES } from '@shared/styles/editDialogStyles';
import { Button } from '@shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/ui/card';
import { Input } from '@shared/ui/input';
import { Label } from '@shared/ui/label';

import type { AdmissionLesson } from '@entities/admission';

interface AdminLessonFormProps {
  lesson: AdmissionLesson | null;
  moduleId: string;
  moduleName: string;
  onSave: (
    data: Pick<
      AdmissionLesson,
      'module_id' | 'name' | 'description' | 'video_url' | 'duration_minutes' | 'homework_duration_minutes'
    >
  ) => void;
  onUpdate: (
    id: string,
    data: Partial<
      Pick<
        AdmissionLesson,
        'name' | 'description' | 'video_url' | 'duration_minutes' | 'homework_duration_minutes' | 'is_visible'
      >
    >
  ) => void;
  onDelete: (id: string) => void;
  isLoading?: boolean;
}

export function AdminLessonForm({
  lesson,
  moduleId,
  moduleName,
  onSave,
  onUpdate,
  onDelete,
  isLoading,
}: AdminLessonFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    video_url: '',
    duration_minutes: 0,
    homework_duration_minutes: 0,
  });

  useEffect(() => {
    if (lesson) {
      setFormData({
        name: lesson.name || '',
        description: lesson.description || '',
        video_url: lesson.video_url || '',
        duration_minutes: lesson.duration_minutes || 0,
        homework_duration_minutes: lesson.homework_duration_minutes || 0,
      });
    } else {
      setFormData({
        name: '',
        description: '',
        video_url: '',
        duration_minutes: 0,
        homework_duration_minutes: 0,
      });
    }
  }, [lesson]);

  const handleSubmit = () => {
    if (!formData.name.trim()) return;

    if (lesson) {
      onUpdate(lesson.id, formData);
    } else {
      onSave({
        module_id: moduleId,
        ...formData,
      });
    }
  };

  const handleDelete = () => {
    if (!lesson) return;
    if (confirm('Удалить урок? Все материалы и пункты ДЗ также будут удалены.')) {
      onDelete(lesson.id);
    }
  };

  const handleToggleVisibility = (isVisible: boolean) => {
    if (!lesson) return;
    onUpdate(lesson.id, { is_visible: isVisible });
  };

  return (
    <Card className={EDIT_DIALOG_STYLES.card}>
      <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
        <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
          <PlayCircle className={EDIT_DIALOG_STYLES.icon} />
          <span>{lesson ? 'Редактирование урока' : 'Новый урок'}</span>
        </CardTitle>
        <p className="text-sm text-muted-foreground mt-1">Модуль: {moduleName}</p>
      </CardHeader>
      <CardContent>
        <div className={EDIT_DIALOG_STYLES.verticalStack}>
          <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
            <Label className={EDIT_DIALOG_STYLES.label}>Название урока *</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Например: Урок 1. Сбор документов"
              className={EDIT_DIALOG_STYLES.input}
            />
          </div>

          <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
            <Label className={EDIT_DIALOG_STYLES.label}>Описание</Label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="О чем этот урок..."
              className={EDIT_DIALOG_STYLES.textarea}
            />
          </div>

          <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
            <Label className={EDIT_DIALOG_STYLES.label}>
              <div className="flex items-center gap-2">
                <Video className="h-4 w-4" />
                URL видео
              </div>
            </Label>
            <Input
              value={formData.video_url}
              onChange={(e) => setFormData({ ...formData, video_url: e.target.value })}
              placeholder="https://youtube.com/watch?v=... или https://vimeo.com/..."
              className={EDIT_DIALOG_STYLES.input}
            />
            <p className="text-xs text-muted-foreground">
              Поддерживаются: YouTube, Vimeo, Kinescope и прямые ссылки на видео
            </p>
          </div>

          <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
            <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
              <Label className={EDIT_DIALOG_STYLES.label}>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Длительность видео (мин)
                </div>
              </Label>
              <Input
                type="number"
                min={0}
                value={formData.duration_minutes}
                onChange={(e) =>
                  setFormData({ ...formData, duration_minutes: parseInt(e.target.value) || 0 })
                }
                className={EDIT_DIALOG_STYLES.input}
              />
            </div>

            <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
              <Label className={EDIT_DIALOG_STYLES.label}>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Время на ДЗ (мин)
                </div>
              </Label>
              <Input
                type="number"
                min={0}
                value={formData.homework_duration_minutes}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    homework_duration_minutes: parseInt(e.target.value) || 0,
                  })
                }
                className={EDIT_DIALOG_STYLES.input}
              />
            </div>
          </div>

          {lesson && (
            <div className={EDIT_DIALOG_STYLES.toggleContainer}>
              <span className={EDIT_DIALOG_STYLES.toggleLabel}>
                {lesson.is_visible ? (
                  <span className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-green-600" />
                    Урок виден студентам
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <EyeOff className="h-4 w-4 text-gray-400" />
                    Урок скрыт от студентов
                  </span>
                )}
              </span>
              <label className={EDIT_DIALOG_STYLES.toggleSwitch}>
                <input
                  type="checkbox"
                  checked={lesson.is_visible}
                  onChange={(e) => handleToggleVisibility(e.target.checked)}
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
              {lesson ? 'Сохранить изменения' : 'Создать урок'}
            </Button>
            {lesson && (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={isLoading}
                title="Удалить урок"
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
