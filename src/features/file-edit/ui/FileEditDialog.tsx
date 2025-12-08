import { useEffect,useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileText, Settings, Tag, Trash2 } from "lucide-react";

import { supabase } from "@shared/api/supabase/client";
import type { Tables } from "@shared/api/supabase/types";
import { useToast } from "@shared/hooks/use-toast";
import { logAdminActivity } from "@shared/lib/activityLog";
import { getErrorMessage } from '@shared/lib/error';
import { EDIT_DIALOG_STYLES } from "@shared/styles/editDialogStyles";
import { Button } from "@shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@shared/ui/card";
import { Checkbox } from "@shared/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@shared/ui/dialog";
import { Input } from "@shared/ui/input";
import { Label } from "@shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@shared/ui/select";
import { Textarea } from "@shared/ui/textarea";

import { useFileDelete } from "@/shared/hooks";
import type { StorageBucket } from "@/shared/types";

type UsefulFile = Tables<"useful_files">;
type FileCategory = Tables<"file_categories">;

interface FileEditDialogProps {
  file: UsefulFile;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function FileEditDialog({
  file,
  open,
  onClose,
  onSuccess,
}: FileEditDialogProps) {
  const [formData, setFormData] = useState({
    name: file.name,
    description: file.description || "",
    category: file.category || "", // Now stores UUID
    isImportant: file.is_important,
    isActive: file.is_active,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const { toast } = useToast();
  const { deleteFile: deleteFromStorage, isDeleting } = useFileDelete();

  // Fetch categories from database
  const { data: categories = [], refetch: refetchCategories } = useQuery({
    queryKey: ["file-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("file_categories")
        .select("*")
        .order("display_order", { ascending: true });

      if (error) throw error;
      return data as FileCategory[];
    },
  });

  // Update form when file changes
  useEffect(() => {
    setFormData({
      name: file.name,
      description: file.description || "",
      category: file.category || (categories.length > 0 ? categories[0].id : ""),
      isImportant: file.is_important,
      isActive: file.is_active,
    });
  }, [file, categories]);

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast({
        variant: "destructive",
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
        variant: "success",
        title: "Успешно",
        description: "Метаданные файла обновлены",
      });

      onSuccess();
    } catch (error) {
      const message = error instanceof Error ? getErrorMessage(error) : "Неизвестная ошибка";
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
        variant: "success",
        title: "Успешно",
        description: "Файл удален",
      });

      onSuccess();
      onClose();
    } catch (error) {
      const message = error instanceof Error ? getErrorMessage(error) : "Неизвестная ошибка";
      toast({
        title: "Ошибка удаления",
        description: message,
        variant: "destructive",
      });
    }
  };

  // Helper to generate value from label (transliteration)
  const generateValue = (label: string): string => {
    const translitMap: { [key: string]: string } = {
      'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'yo', 'ж': 'zh',
      'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
      'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'h', 'ц': 'ts',
      'ч': 'ch', 'ш': 'sh', 'щ': 'sch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
    };

    return label
      .toLowerCase()
      .split('')
      .map(char => translitMap[char] || char)
      .join('')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleCreateCategory = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;

    if (!newCategoryName.trim()) {
      toast({ title: "Ошибка", description: "Введите название категории", variant: "destructive" });
      return;
    }

    try {
      const value = generateValue(newCategoryName);
      const maxOrder = categories.length > 0 ? Math.max(...categories.map(c => c.display_order)) : 0;

      const { data, error } = await supabase.from("file_categories").insert({
        value,
        label: newCategoryName,
        display_order: maxOrder + 1,
      }).select().single();

      if (error) throw error;

      toast({
        variant: "success",
        title: "Успешно", description: "Категория создана" });

      // Refresh categories
      await refetchCategories();

      // Set the new category as selected
      setFormData({ ...formData, category: data.id });

      // Reset form
      setNewCategoryName("");
    } catch (error) {
      const message = error instanceof Error ? getErrorMessage(error) : "Неизвестная ошибка";
      toast({ title: "Ошибка", description: message, variant: "destructive" });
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
                    {/* Input field for creating new category */}
                    <div className="p-2 border-b" onKeyDown={(e) => e.stopPropagation()}>
                      <Input
                        placeholder="Создать категорию"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          handleCreateCategory(e as any);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        onFocus={(e) => e.stopPropagation()}
                        className="h-8 text-sm"
                      />
                    </div>

                    {/* Existing categories */}
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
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
