/**
 * ПРИМЕР ИСПОЛЬЗОВАНИЯ ЭТАЛОННЫХ СТИЛЕЙ ДЛЯ ДИАЛОГОВ РЕДАКТИРОВАНИЯ
 *
 * Этот файл является ШАБЛОНОМ для создания диалогов редактирования.
 * Скопируйте структуру и замените данные на свои.
 *
 * Основан на: src/pages/admin/Students.tsx (диалог "Профиль абитуриента")
 * Стили: src/styles/editDialogStyles.ts
 */

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { User, Mail, Phone, MapPin, Calendar, Trash2 } from "lucide-react";
import { EDIT_DIALOG_STYLES } from "@/styles/editDialogStyles";

// Типы данных (замените на свои)
interface ExampleData {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city: string;
  birthDate: string;
  comment: string;
  transferEnabled: boolean;
  dormitoryEnabled: boolean;
}

interface EditDialogExampleProps {
  isOpen: boolean;
  onClose: () => void;
  data: ExampleData | null;
  onSave: (data: ExampleData) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function EditDialogExample({
  isOpen,
  onClose,
  data,
  onSave,
  onDelete,
}: EditDialogExampleProps) {
  const [editedData, setEditedData] = useState<ExampleData | null>(data);
  const [originalData, setOriginalData] = useState<ExampleData | null>(data);

  // Проверка наличия изменений
  const hasChanges = () => {
    if (!editedData || !originalData) return false;
    return JSON.stringify(editedData) !== JSON.stringify(originalData);
  };

  // Обработчик сохранения
  const handleSave = async () => {
    if (!editedData) return;
    await onSave(editedData);
    setOriginalData({ ...editedData });
  };

  // Обработчик удаления
  const handleDelete = async () => {
    if (!editedData) return;
    const confirmText = `Удалить запись "${editedData.firstName} ${editedData.lastName}"?`;
    if (window.confirm(confirmText)) {
      await onDelete(editedData.id);
      onClose();
    }
  };

  // Обработчик закрытия с проверкой изменений
  const handleDialogClose = (open: boolean) => {
    if (!open && hasChanges()) {
      const confirmText = "У вас есть несохраненные изменения. Закрыть без сохранения?";
      if (!window.confirm(confirmText)) {
        return;
      }
    }
    if (!open) {
      onClose();
    }
  };

  if (!editedData) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleDialogClose}>
      <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
        <DialogHeader>
          <DialogTitle>Редактирование профиля</DialogTitle>
        </DialogHeader>

        {/* Прокручиваемая область с контентом */}
        <div className={EDIT_DIALOG_STYLES.scrollableArea}>

          {/* ============= КАРТОЧКА 1: ЛИЧНЫЕ ДАННЫЕ ============= */}
          <Card className={EDIT_DIALOG_STYLES.card}>
            <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
              <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                <User className={EDIT_DIALOG_STYLES.icon} />
                <span>Личные данные</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>

                {/* Левая колонка - ФИО */}
                <div className={EDIT_DIALOG_STYLES.verticalStack}>
                  {/* Фамилия */}
                  <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                    <Label htmlFor="lastName" className={EDIT_DIALOG_STYLES.label}>
                      Фамилия
                    </Label>
                    <Input
                      id="lastName"
                      value={editedData.lastName}
                      onChange={(e) =>
                        setEditedData({ ...editedData, lastName: e.target.value })
                      }
                      className={EDIT_DIALOG_STYLES.input}
                    />
                  </div>

                  {/* Имя */}
                  <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                    <Label htmlFor="firstName" className={EDIT_DIALOG_STYLES.label}>
                      Имя
                    </Label>
                    <Input
                      id="firstName"
                      value={editedData.firstName}
                      onChange={(e) =>
                        setEditedData({ ...editedData, firstName: e.target.value })
                      }
                      className={EDIT_DIALOG_STYLES.input}
                    />
                  </div>
                </div>

                {/* Правая колонка - Контакты */}
                <div className={EDIT_DIALOG_STYLES.verticalStack}>
                  {/* Email с иконкой */}
                  <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                    <Label htmlFor="email" className={EDIT_DIALOG_STYLES.label}>
                      Электронная почта
                    </Label>
                    <div className={EDIT_DIALOG_STYLES.iconContainer}>
                      <Mail className={EDIT_DIALOG_STYLES.inputIcon} />
                      <Input
                        id="email"
                        value={editedData.email}
                        onChange={(e) =>
                          setEditedData({ ...editedData, email: e.target.value })
                        }
                        className={EDIT_DIALOG_STYLES.inputWithIcon}
                      />
                    </div>
                  </div>

                  {/* Телефон с иконкой */}
                  <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                    <Label htmlFor="phone" className={EDIT_DIALOG_STYLES.label}>
                      Телефон
                    </Label>
                    <div className={EDIT_DIALOG_STYLES.iconContainer}>
                      <Phone className={EDIT_DIALOG_STYLES.inputIcon} />
                      <Input
                        id="phone"
                        value={editedData.phone}
                        onChange={(e) =>
                          setEditedData({ ...editedData, phone: e.target.value })
                        }
                        className={EDIT_DIALOG_STYLES.inputWithIcon}
                      />
                    </div>
                  </div>

                  {/* Два поля в ряд */}
                  <div className={EDIT_DIALOG_STYLES.gridTwoFields}>
                    {/* Город */}
                    <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                      <Label htmlFor="city" className={EDIT_DIALOG_STYLES.label}>
                        Город
                      </Label>
                      <div className={EDIT_DIALOG_STYLES.iconContainer}>
                        <MapPin className={EDIT_DIALOG_STYLES.inputIcon} />
                        <Input
                          id="city"
                          value={editedData.city}
                          onChange={(e) =>
                            setEditedData({ ...editedData, city: e.target.value })
                          }
                          className={EDIT_DIALOG_STYLES.inputWithIcon}
                        />
                      </div>
                    </div>

                    {/* Дата рождения */}
                    <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                      <Label htmlFor="birthDate" className={EDIT_DIALOG_STYLES.label}>
                        Дата рождения
                      </Label>
                      <div className={EDIT_DIALOG_STYLES.iconContainer}>
                        <Calendar className={EDIT_DIALOG_STYLES.inputIcon} />
                        <Input
                          id="birthDate"
                          type="date"
                          value={editedData.birthDate}
                          onChange={(e) =>
                            setEditedData({ ...editedData, birthDate: e.target.value })
                          }
                          className={EDIT_DIALOG_STYLES.inputWithIcon}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ============= КАРТОЧКА 2: КОММЕНТАРИЙ И УСЛУГИ ============= */}
          <Card className={EDIT_DIALOG_STYLES.card}>
            <CardContent className={EDIT_DIALOG_STYLES.cardContent}>
              <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>

                {/* Левая колонка - Комментарий */}
                <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                  <Label htmlFor="comment" className={EDIT_DIALOG_STYLES.label}>
                    Комментарий менеджера
                  </Label>
                  <textarea
                    id="comment"
                    value={editedData.comment}
                    onChange={(e) =>
                      setEditedData({ ...editedData, comment: e.target.value })
                    }
                    className={EDIT_DIALOG_STYLES.textarea}
                  />
                </div>

                {/* Правая колонка - Переключатели */}
                <div className={EDIT_DIALOG_STYLES.verticalStack}>
                  <Label className={EDIT_DIALOG_STYLES.label}>
                    Дополнительные услуги
                  </Label>

                  <div className="space-y-3">
                    {/* Переключатель 1 */}
                    <div className={EDIT_DIALOG_STYLES.toggleContainer}>
                      <span className={EDIT_DIALOG_STYLES.toggleLabel}>Трансфер</span>
                      <label className={EDIT_DIALOG_STYLES.toggleSwitch}>
                        <input
                          type="checkbox"
                          checked={editedData.transferEnabled}
                          onChange={(e) =>
                            setEditedData({
                              ...editedData,
                              transferEnabled: e.target.checked,
                            })
                          }
                          className={EDIT_DIALOG_STYLES.toggleInput}
                        />
                        <div className={EDIT_DIALOG_STYLES.toggleVisual}></div>
                      </label>
                    </div>

                    {/* Переключатель 2 */}
                    <div className={EDIT_DIALOG_STYLES.toggleContainer}>
                      <span className={EDIT_DIALOG_STYLES.toggleLabel}>Общежитие</span>
                      <label className={EDIT_DIALOG_STYLES.toggleSwitch}>
                        <input
                          type="checkbox"
                          checked={editedData.dormitoryEnabled}
                          onChange={(e) =>
                            setEditedData({
                              ...editedData,
                              dormitoryEnabled: e.target.checked,
                            })
                          }
                          className={EDIT_DIALOG_STYLES.toggleInput}
                        />
                        <div className={EDIT_DIALOG_STYLES.toggleVisual}></div>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* ============= КАРТОЧКА 3: ПРОГРЕСС (ОПЦИОНАЛЬНО) ============= */}
          <Card className={EDIT_DIALOG_STYLES.cardAccentBorder}>
            <CardContent className={EDIT_DIALOG_STYLES.progressContainer}>
              <div className={EDIT_DIALOG_STYLES.progressText}>
                <span className={EDIT_DIALOG_STYLES.progressLabel}>
                  Прогресс оформления
                </span>
                <span className={EDIT_DIALOG_STYLES.progressValue}>85%</span>
              </div>
              <div className={EDIT_DIALOG_STYLES.progressBg}>
                <div
                  className={EDIT_DIALOG_STYLES.progressFill}
                  style={{ width: "85%" }}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ============= КНОПКИ ДЕЙСТВИЙ (ФУТЕР ДИАЛОГА) ============= */}
        <div className={EDIT_DIALOG_STYLES.actionButtons}>
          <Button
            className={EDIT_DIALOG_STYLES.primaryButton}
            onClick={handleSave}
            disabled={!hasChanges()}
          >
            Сохранить изменения
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            title="Удалить"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * ИНСТРУКЦИЯ ПО ИСПОЛЬЗОВАНИЮ:
 *
 * 1. Скопируйте этот файл и переименуйте под вашу сущность (например, EditUniversityDialog.tsx)
 *
 * 2. Замените типы данных (ExampleData) на свои
 *
 * 3. Замените поля в форме на нужные вам
 *
 * 4. Измените заголовки карточек и labels полей
 *
 * 5. Удалите ненужные карточки (например, карточку с прогрессом)
 *
 * 6. При необходимости добавьте дополнительные карточки, следуя структуре существующих
 *
 * 7. Все стили уже применены из EDIT_DIALOG_STYLES - не изменяйте их, если хотите
 *    сохранить единообразие UI
 *
 * 8. Если нужны специфические стили для конкретного диалога, добавьте их
 *    локально через className, но старайтесь использовать эталонные стили
 */
