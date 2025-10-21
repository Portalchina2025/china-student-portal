import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EDIT_DIALOG_STYLES } from "@/styles/editDialogStyles";
import { FileText, Tag, Settings, Trash2 } from "lucide-react";
import { useFileDelete } from "@/shared/hooks";
import type { StorageBucket } from "@/shared/types";
import { logAdminActivity } from "@/lib/activityLog";

type UsefulFile = Tables<"useful_files">;

interface FileEditDialogProps {
  file: UsefulFile;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const CATEGORIES = [
  { value: "guides", label: "Руководства" },
  { value: "forms", label: "Бланки и формы" },
  { value: "presentations", label: "Презентации" },
  { value: "videos", label: "Видеоматериалы" },
  { value: "other", label: "Прочее" },
];

export default function FileEditDialog({
  file,
  open,
  onClose,
  onSuccess,
}: FileEditDialogProps) {
  const [formData, setFormData] = useState({
    name: file.name,
    description: file.description || "",
    category: file.category || "guides",
    isImportant: file.is_important,
    isActive: file.is_active,
  });
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const { deleteFile: deleteFromStorage, isDeleting } = useFileDelete();

  // Update form when file changes
  useEffect(() => {
    setFormData({
      name: file.name,
      description: file.description || "",
      category: file.category || "guides",
      isImportant: file.is_important,
      isActive: file.is_active,
    });
  }, [file]);

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast({
        title: "Ошибка",
        description: "Название файла обязательно",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("useful_files")
        .update({
          name: formData.name,
          description: formData.description || null,
          category: formData.category,
          is_important: formData.isImportant,
          is_active: formData.isActive,
        })
        .eq("id", file.id);

      if (error) throw error;

      // Log edit activity
      await logAdminActivity({
        actionType: 'edit',
        entityType: 'useful_file',
        entityId: file.id,
        entityName: formData.name,
        details: {
          category: formData.category,
          is_active: formData.isActive,
        },
      });

      toast({
        title: "Успешно",
        description: "Метаданные файла обновлены",
      });

      onSuccess();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Неизвестная ошибка";
      toast({
        title: "Ошибка сохранения",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Удалить файл "${file.name}"? Это действие нельзя отменить.`)) {
      return;
    }

    try {
      // 1. Delete from S3
      await deleteFromStorage({
        bucket: file.s3_bucket as StorageBucket,
        path: file.s3_key,
      });

      // 2. Delete from DB
      const { error: dbError } = await supabase
        .from("useful_files")
        .delete()
        .eq("id", file.id);

      if (dbError) throw dbError;

      // Log delete activity
      await logAdminActivity({
        actionType: 'delete',
        entityType: 'useful_file',
        entityId: file.id,
        entityName: file.name,
        details: {
          category: file.category,
          file_size: file.file_size,
        },
      });

      toast({
        title: "Успешно",
        description: "Файл удален",
      });

      onSuccess();
      onClose();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Неизвестная ошибка";
      toast({
        title: "Ошибка удаления",
        description: message,
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
        <DialogHeader>
          <DialogTitle>Редактировать метаданные</DialogTitle>
        </DialogHeader>

        {/* Прокручиваемая область с карточками */}
        <div className={EDIT_DIALOG_STYLES.scrollableArea}>

          {/* КАРТОЧКА 1: Основная информация */}
          <Card className={EDIT_DIALOG_STYLES.card}>
            <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
              <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                <FileText className={EDIT_DIALOG_STYLES.icon} />
                <span>Основная информация</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={EDIT_DIALOG_STYLES.verticalStack}>
                {/* Название */}
                <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                  <Label className={EDIT_DIALOG_STYLES.label}>Название файла *</Label>
                  <Input
                    placeholder="Введите название"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    className={EDIT_DIALOG_STYLES.input}
                  />
                </div>

                {/* Описание */}
                <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                  <Label className={EDIT_DIALOG_STYLES.label}>Описание</Label>
                  <textarea
                    placeholder="Краткое описание файла..."
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className="w-full min-h-[80px] px-3 py-2 text-sm rounded-md border border-input bg-muted/50 resize-none"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* КАРТОЧКА 2: Категория */}
          <Card className={EDIT_DIALOG_STYLES.card}>
            <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
              <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                <Tag className={EDIT_DIALOG_STYLES.icon} />
                <span>Категория</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                <Label className={EDIT_DIALOG_STYLES.label}>Категория *</Label>
                <Select
                  value={formData.category}
                  onValueChange={(v) => setFormData({ ...formData, category: v })}
                >
                  <SelectTrigger className={EDIT_DIALOG_STYLES.input}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat.value} value={cat.value}>
                        {cat.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* КАРТОЧКА 3: Настройки */}
          <Card className={EDIT_DIALOG_STYLES.card}>
            <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
              <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                <Settings className={EDIT_DIALOG_STYLES.icon} />
                <span>Настройки</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={EDIT_DIALOG_STYLES.verticalStack}>
                {/* Важный файл */}
                <div className={EDIT_DIALOG_STYLES.toggleContainer}>
                  <span className={EDIT_DIALOG_STYLES.toggleLabel}>Отметить как важный</span>
                  <label className={EDIT_DIALOG_STYLES.toggleSwitch}>
                    <input
                      type="checkbox"
                      checked={formData.isImportant}
                      onChange={(e) =>
                        setFormData({ ...formData, isImportant: e.target.checked })
                      }
                      className={EDIT_DIALOG_STYLES.toggleInput}
                    />
                    <div className={EDIT_DIALOG_STYLES.toggleVisual}></div>
                  </label>
                </div>

                {/* Файл активен */}
                <div className={EDIT_DIALOG_STYLES.toggleContainer}>
                  <span className={EDIT_DIALOG_STYLES.toggleLabel}>Файл активен (доступен студентам)</span>
                  <label className={EDIT_DIALOG_STYLES.toggleSwitch}>
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) =>
                        setFormData({ ...formData, isActive: e.target.checked })
                      }
                      className={EDIT_DIALOG_STYLES.toggleInput}
                    />
                    <div className={EDIT_DIALOG_STYLES.toggleVisual}></div>
                  </label>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Кнопки действий */}
        <div className={EDIT_DIALOG_STYLES.actionButtons}>
          <Button
            className={EDIT_DIALOG_STYLES.primaryButton}
            onClick={handleSave}
            disabled={isSaving || !formData.name.trim() || isDeleting}
          >
            {isSaving ? "Сохранение..." : "Сохранить изменения"}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={handleDelete}
            disabled={isSaving || isDeleting}
            title="Удалить файл"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
