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

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Редактировать метаданные</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Название файла *</Label>
            <Input
              placeholder="Введите название"
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
            />
          </div>
          <div>
            <Label>Описание</Label>
            <Textarea
              placeholder="Краткое описание файла"
              rows={3}
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
            />
          </div>
          <div>
            <Label>Категория *</Label>
            <Select
              value={formData.category}
              onValueChange={(v) => setFormData({ ...formData, category: v })}
            >
              <SelectTrigger>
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
          <div className="flex items-center space-x-2">
            <Checkbox
              id="important-edit"
              checked={formData.isImportant}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, isImportant: !!checked })
              }
            />
            <label
              htmlFor="important-edit"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Отметить как важный
            </label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="active-edit"
              checked={formData.isActive}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, isActive: !!checked })
              }
            />
            <label
              htmlFor="active-edit"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              Файл активен (доступен студентам)
            </label>
          </div>
          <div className="flex gap-2 pt-4">
            <Button
              variant="outline"
              className="flex-1"
              onClick={onClose}
              disabled={isSaving}
            >
              Отмена
            </Button>
            <Button
              className="flex-1 bg-primary hover:bg-primary/90 text-white"
              onClick={handleSave}
              disabled={isSaving || !formData.name.trim()}
            >
              {isSaving ? "Сохранение..." : "Сохранить"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
