import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import AdminLayout from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Search, FileText, Download, Trash2, Edit, Upload as UploadIcon } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useFileUpload, useFileDownload, useFileDelete } from "@/shared/hooks";
import { validateFile, formatFileSize, generateUniqueFileName } from "@/shared/lib/validation";
import type { StorageBucket } from "@/shared/types";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import FileEditDialog from "@/components/admin/FileEditDialog";
import FileReplaceDialog from "@/components/admin/FileReplaceDialog";

type UsefulFile = Tables<"useful_files">;

const CATEGORIES = [
  { value: "all", label: "Все категории" },
  { value: "guides", label: "Руководства" },
  { value: "forms", label: "Бланки и формы" },
  { value: "presentations", label: "Презентации" },
  { value: "videos", label: "Видеоматериалы" },
  { value: "other", label: "Прочее" },
];

// Allowed MIME types for useful files
const ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'video/mp4',
  'video/quicktime',
];

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

export default function FilesManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "guides",
    isImportant: false,
  });

  const [editingFile, setEditingFile] = useState<UsefulFile | null>(null);
  const [replacingFile, setReplacingFile] = useState<UsefulFile | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { upload, isUploading, progress, error: uploadError, reset: resetUpload } = useFileUpload();
  const { download, isDownloading } = useFileDownload();
  const { deleteFile: deleteFromStorage, isDeleting } = useFileDelete();

  // Fetch all useful files
  const { data: files = [], isLoading } = useQuery({
    queryKey: ["useful-files"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("useful_files")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data as UsefulFile[];
    },
  });

  // Upload file mutation
  const uploadMutation = useMutation({
    mutationFn: async ({
      file,
      name,
      description,
      category,
      isImportant,
    }: {
      file: File;
      name: string;
      description: string;
      category: string;
      isImportant: boolean;
    }) => {
      // 1. Validate file
      const validation = validateFile(file, {
        maxSize: MAX_FILE_SIZE,
        allowedMimeTypes: ALLOWED_MIME_TYPES,
      });

      if (!validation.valid) {
        throw new Error(validation.errors.join(", "));
      }

      // 2. Upload to S3 with sanitized file name
      const fileName = generateUniqueFileName(file.name, category);
      const result = await upload({
        bucket: "useful-files" as StorageBucket,
        file,
        path: fileName,
      });

      if (!result.success) {
        throw new Error(result.error || "Ошибка загрузки в S3");
      }

      // 3. Save metadata to DB
      const { error: dbError } = await supabase.from("useful_files").insert({
        name,
        description: description || null,
        category,
        s3_bucket: "useful-files",
        s3_key: result.s3Key!,
        file_size: result.fileSize!,
        mime_type: result.mimeType!,
        file_type: file.name.split(".").pop() || null,
        is_important: isImportant,
        is_active: true,
        downloads: 0,
      });

      if (dbError) throw dbError;

      return result;
    },
    onSuccess: () => {
      toast({
        title: "Успешно",
        description: "Файл загружен",
      });
      queryClient.invalidateQueries({ queryKey: ["useful-files"] });
      setIsUploadDialogOpen(false);
      resetForm();
      resetUpload();
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка загрузки",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Download file mutation
  const downloadMutation = useMutation({
    mutationFn: async (file: UsefulFile) => {
      const blob = await download({
        bucket: file.s3_bucket as StorageBucket,
        path: file.s3_key,
      });

      // Trigger browser download
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Increment download count
      await supabase
        .from("useful_files")
        .update({ downloads: (file.downloads || 0) + 1 })
        .eq("id", file.id);
    },
    onSuccess: () => {
      toast({
        title: "Успешно",
        description: "Файл скачан",
      });
      queryClient.invalidateQueries({ queryKey: ["useful-files"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка скачивания",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Delete file mutation
  const deleteMutation = useMutation({
    mutationFn: async (file: UsefulFile) => {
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
    },
    onSuccess: () => {
      toast({
        title: "Успешно",
        description: "Файл удален",
      });
      queryClient.invalidateQueries({ queryKey: ["useful-files"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка удаления",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async () => {
    if (!selectedFile || !formData.name) {
      toast({
        title: "Ошибка",
        description: "Выберите файл и укажите название",
        variant: "destructive",
      });
      return;
    }

    await uploadMutation.mutateAsync({
      file: selectedFile,
      name: formData.name,
      description: formData.description,
      category: formData.category,
      isImportant: formData.isImportant,
    });
  };

  const resetForm = () => {
    setSelectedFile(null);
    setFormData({
      name: "",
      description: "",
      category: "guides",
      isImportant: false,
    });
  };

  // Filtering
  const filteredFiles = files.filter((file) => {
    const matchesSearch =
      file.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (file.description &&
        file.description.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory =
      selectedCategory === "all" || file.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <AdminLayout currentPage="files">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Полезные файлы</h1>
            <p className="text-muted-foreground">
              Управление базой файлов ({files.length})
            </p>
          </div>
          <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Загрузить файл
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Новый файл</DialogTitle>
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
                    onValueChange={(v) =>
                      setFormData({ ...formData, category: v })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.filter((cat) => cat.value !== "all").map((cat) => (
                        <SelectItem key={cat.value} value={cat.value}>
                          {cat.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="important"
                    checked={formData.isImportant}
                    onCheckedChange={(checked) =>
                      setFormData({ ...formData, isImportant: !!checked })
                    }
                  />
                  <label
                    htmlFor="important"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Отметить как важный
                  </label>
                </div>
                <div>
                  <Label>Файл *</Label>
                  <Input
                    type="file"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp4,.mov"
                  />
                  {selectedFile && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Выбран: {selectedFile.name} (
                      {formatFileSize(selectedFile.size)})
                    </p>
                  )}
                </div>

                {/* Progress bar */}
                {isUploading && progress && (
                  <div className="space-y-2">
                    <Progress value={progress.percentage} />
                    <p className="text-sm text-muted-foreground text-center">
                      Загрузка: {progress.percentage.toFixed(0)}%
                    </p>
                  </div>
                )}

                {/* Upload error */}
                {uploadError && (
                  <p className="text-sm text-destructive">{uploadError}</p>
                )}

                <Button
                  className="w-full"
                  onClick={handleSubmit}
                  disabled={!selectedFile || !formData.name || isUploading}
                >
                  {isUploading ? "Загрузка..." : "Загрузить файл"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск файлов..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Категория" />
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

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Загрузка...</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredFiles.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <p className="text-muted-foreground">Файлы не найдены</p>
                </CardContent>
              </Card>
            ) : (
              filteredFiles.map((file) => (
                <Card key={file.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-4">
                        <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                          <FileText className="h-6 w-6 text-accent" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-lg">
                              {file.name}
                            </CardTitle>
                            {file.is_important && (
                              <Badge variant="destructive">Важно</Badge>
                            )}
                            {!file.is_active && (
                              <Badge variant="secondary">Неактивен</Badge>
                            )}
                          </div>
                          {file.description && (
                            <p className="text-sm text-muted-foreground mt-1">
                              {file.description}
                            </p>
                          )}
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            <span>
                              Категория:{" "}
                              {CATEGORIES.find((c) => c.value === file.category)
                                ?.label || file.category}
                            </span>
                            <span>{formatFileSize(file.file_size || 0)}</span>
                            <span>Скачиваний: {file.downloads}</span>
                            <span>
                              {new Date(file.created_at).toLocaleDateString(
                                "ru-RU"
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => downloadMutation.mutate(file)}
                          disabled={isDownloading}
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingFile(file)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setReplacingFile(file)}
                        >
                          <UploadIcon className="h-4 w-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Удалить файл?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Файл <strong>{file.name}</strong> будет удален
                                навсегда. Это действие нельзя отменить.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Отмена</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => deleteMutation.mutate(file)}
                                className="bg-destructive hover:bg-destructive/90"
                                disabled={isDeleting}
                              >
                                Удалить
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  </CardHeader>
                </Card>
              ))
            )}
          </div>
        )}
      </div>

      {/* Edit Dialog */}
      {editingFile && (
        <FileEditDialog
          file={editingFile}
          open={!!editingFile}
          onClose={() => setEditingFile(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["useful-files"] });
            setEditingFile(null);
          }}
        />
      )}

      {/* Replace Dialog */}
      {replacingFile && (
        <FileReplaceDialog
          file={replacingFile}
          open={!!replacingFile}
          onClose={() => setReplacingFile(null)}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ["useful-files"] });
            setReplacingFile(null);
          }}
        />
      )}
    </AdminLayout>
  );
}
