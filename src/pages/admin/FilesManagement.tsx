import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronUp, Download, Edit2, FileText, GripVertical,Plus, Search, Settings, Trash2, Upload as UploadIcon } from "lucide-react";

import { supabase } from "@shared/api/supabase/client";
import type { Tables } from "@shared/api/supabase/types";
import { useToast } from "@shared/hooks/use-toast";
import { logAdminActivity } from "@shared/lib/activityLog";
import { getErrorMessage } from '@shared/lib/error';
import { Badge } from "@shared/ui/badge";
import { Button } from "@shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@shared/ui/card";
import { Checkbox } from "@shared/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@shared/ui/dialog";
import { Input } from "@shared/ui/input";
import { Label } from "@shared/ui/label";
import { Progress } from "@shared/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@shared/ui/select";
import { Textarea } from "@shared/ui/textarea";
import { FileEditDialog } from "@features/file-edit";
import { FileReplaceDialog } from "@features/file-replace";

import { useFileDelete,useFileDownload, useFileUpload } from "@/shared/hooks";
import { formatFileSize, generateUniqueFileName,validateFile } from "@/shared/lib/validation";
import type { StorageBucket } from "@/shared/types";

type UsefulFile = Tables<"useful_files">;
type FileCategory = Tables<"file_categories">;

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
  const [sortBy, setSortBy] = useState<"name" | "category" | "size" | "downloads">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "", // Now stores UUID
    isImportant: false,
  });

  const [editingFile, setEditingFile] = useState<UsefulFile | null>(null);
  const [replacingFile, setReplacingFile] = useState<UsefulFile | null>(null);
  const [isCategoriesDialogOpen, setIsCategoriesDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<FileCategory | null>(null);
  const [categoryFormData, setCategoryFormData] = useState({ label: "" });
  const [draggedCategory, setDraggedCategory] = useState<FileCategory | null>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { upload, isUploading, progress, error: uploadError, reset: resetUpload } = useFileUpload();
  const { download, isDownloading } = useFileDownload();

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

  // Fetch categories
  const { data: categories = [], isLoading: isCategoriesLoading } = useQuery({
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
    onSuccess: async (_data, variables) => {
      // Log upload activity
      await logAdminActivity({
        actionType: 'upload',
        entityType: 'useful_file',
        entityName: variables.name,
        details: {
          category: variables.category,
          file_size: variables.file.size,
        },
      });

      toast({
        variant: "success",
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
        description: getErrorMessage(error),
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
        variant: "success",
        title: "Успешно",
        description: "Файл скачан",
      });
      queryClient.invalidateQueries({ queryKey: ["useful-files"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Ошибка скачивания",
        description: getErrorMessage(error),
        variant: "destructive",
      });
    },
  });

  // Helper to generate value from label
  const generateValue = (label: string): string => {
    // Simple transliteration and slug generation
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

  // Create category mutation
  const createCategoryMutation = useMutation({
    mutationFn: async (label: string) => {
      const value = generateValue(label);
      const maxOrder = categories.length > 0 ? Math.max(...categories.map(c => c.display_order)) : 0;
      const { error } = await supabase.from("file_categories").insert({
        value,
        label,
        display_order: maxOrder + 1,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        variant: "success",
        title: "Успешно", description: "Категория создана" });
      queryClient.invalidateQueries({ queryKey: ["file-categories"] });
      setCategoryFormData({ label: "" });
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: getErrorMessage(error), variant: "destructive" });
    },
  });

  // Update category mutation
  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, label }: { id: string; label: string }) => {
      const { error } = await supabase.from("file_categories").update({ label }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        variant: "success",
        title: "Успешно", description: "Категория обновлена" });
      queryClient.invalidateQueries({ queryKey: ["file-categories"] });
      setEditingCategory(null);
      setCategoryFormData({ label: "" });
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: getErrorMessage(error), variant: "destructive" });
    },
  });

  // Reorder categories mutation
  const reorderCategoriesMutation = useMutation({
    mutationFn: async (reorderedCategories: FileCategory[]) => {
      // Update display_order for all categories
      const updates = reorderedCategories.map((cat, index) =>
        supabase.from("file_categories").update({ display_order: index + 1 }).eq("id", cat.id)
      );
      await Promise.all(updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["file-categories"] });
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: "Не удалось изменить порядок", variant: "destructive" });
    },
  });

  // Delete category mutation
  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("file_categories").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast({
        variant: "success",
        title: "Успешно", description: "Категория удалена" });
      queryClient.invalidateQueries({ queryKey: ["file-categories"] });
    },
    onError: (error: Error) => {
      toast({ title: "Ошибка", description: getErrorMessage(error), variant: "destructive" });
    },
  });

  const handleSubmit = async () => {
    if (!selectedFile || !formData.name) {
      toast({
        variant: "destructive",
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

  const handleCategorySubmit = () => {
    if (!categoryFormData.label.trim()) {
      toast({ title: "Ошибка", description: "Введите название категории", variant: "destructive" });
      return;
    }

    if (editingCategory) {
      updateCategoryMutation.mutate({
        id: editingCategory.id,
        label: categoryFormData.label,
      });
    } else {
      createCategoryMutation.mutate(categoryFormData.label);
    }
  };

  const handleEditCategory = (category: FileCategory) => {
    setEditingCategory(category);
    setCategoryFormData({ label: category.label });
  };

  const handleCancelCategoryEdit = () => {
    setEditingCategory(null);
    setCategoryFormData({ label: "" });
  };

  const handleDragStart = (category: FileCategory) => {
    setDraggedCategory(category);
  };

  const handleDragOver = (e: React.DragEvent, targetCategory: FileCategory) => {
    e.preventDefault();
    if (!draggedCategory || draggedCategory.id === targetCategory.id) return;

    const reordered = [...categories];
    const draggedIndex = reordered.findIndex(c => c.id === draggedCategory.id);
    const targetIndex = reordered.findIndex(c => c.id === targetCategory.id);

    reordered.splice(draggedIndex, 1);
    reordered.splice(targetIndex, 0, draggedCategory);

    // Update locally for immediate feedback
    queryClient.setQueryData(["file-categories"], reordered);
  };

  const handleDragEnd = () => {
    if (draggedCategory) {
      reorderCategoriesMutation.mutate(categories);
      setDraggedCategory(null);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setFormData({
      name: "",
      description: "",
      category: categories.length > 0 ? categories[0].id : "",
      isImportant: false,
    });
  };

  const handleSortClick = (field: "name" | "category" | "size" | "downloads") => {
    if (sortBy === field) {
      // Toggle between asc, desc, and off
      if (sortOrder === "asc") {
        setSortOrder("desc");
      } else if (sortOrder === "desc") {
        // Turn off sorting - go back to default (name asc)
        if (field !== "name") {
          setSortBy("name");
          setSortOrder("asc");
        } else {
          setSortOrder("asc");
        }
      }
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  // Prepare categories for select (with "all" option)
  const categoriesWithAll = [
    { value: "all", label: "Все категории" },
    ...categories.map((cat) => ({ value: cat.value, label: cat.label })),
  ];

  // Filtering and sorting
  const filteredFiles = files
    .filter((file) => {
      const matchesSearch =
        file.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (file.description &&
          file.description.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesCategory =
        selectedCategory === "all" || file.category === selectedCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      let compareResult = 0;
      if (sortBy === "name") {
        compareResult = a.name.localeCompare(b.name);
      } else if (sortBy === "category") {
        compareResult = (a.category || "").localeCompare(b.category || "");
      } else if (sortBy === "size") {
        compareResult = (a.file_size || 0) - (b.file_size || 0);
      } else if (sortBy === "downloads") {
        compareResult = (a.downloads || 0) - (b.downloads || 0);
      }
      return sortOrder === "asc" ? compareResult : -compareResult;
    });

  return (
      <div className="flex flex-col gap-6">
        {/* Header section with filters */}
        <div className="space-y-6">
          <div className="flex gap-4">
            <Dialog open={isUploadDialogOpen} onOpenChange={setIsUploadDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90 text-white">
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
                        {categories.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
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
                    className="w-full bg-primary hover:bg-primary/90 text-white"
                    onClick={handleSubmit}
                    disabled={!selectedFile || !formData.name || isUploading}
                  >
                    {isUploading ? "Загрузка..." : "Загрузить файл"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Поиск файлов..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white"
              />
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setIsCategoriesDialogOpen(true)}
              title="Управление категориями"
              className="bg-white"
            >
              <Settings className="h-4 w-4" />
            </Button>

            <Select value={selectedCategory} onValueChange={setSelectedCategory}>
              <SelectTrigger className="w-[200px] bg-white">
                <SelectValue placeholder="Категория" />
              </SelectTrigger>
              <SelectContent>
                {categoriesWithAll.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* List section */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-muted-foreground">Загрузка файлов...</div>
          </div>
        ) : (
          <div className="border rounded-lg overflow-hidden flex flex-col" style={{height: "calc(100vh - 240px)", gap: 0}}>
            {/* Header */}
            {filteredFiles.length > 0 && (
              <div className="grid gap-4 px-4 py-2 text-xs font-bold text-foreground uppercase tracking-wider border-b bg-background" style={{gridTemplateColumns: "2.5fr 2fr 1fr 0.7fr 80px 120px", flexShrink: 0}}>
                <button
                  onClick={() => handleSortClick("name")}
                  className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer text-left"
                >
                  Название
                  <div className="w-3 h-3">
                    {sortBy === "name" ? (
                      sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3 opacity-30" />
                    )}
                  </div>
                </button>
                <div className="text-left">Описание</div>
                <button
                  onClick={() => handleSortClick("category")}
                  className="flex items-center justify-center gap-1 hover:text-foreground transition-colors cursor-pointer"
                >
                  Категория
                  <div className="w-3 h-3">
                    {sortBy === "category" ? (
                      sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3 opacity-30" />
                    )}
                  </div>
                </button>
                <button
                  onClick={() => handleSortClick("size")}
                  className="flex items-center justify-center gap-1 hover:text-foreground transition-colors cursor-pointer"
                >
                  Размер
                  <div className="w-3 h-3">
                    {sortBy === "size" ? (
                      sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3 opacity-30" />
                    )}
                  </div>
                </button>
                <button
                  onClick={() => handleSortClick("downloads")}
                  className="flex items-center justify-center gap-1 hover:text-foreground transition-colors cursor-pointer"
                >
                  Скачивания
                  <div className="w-3 h-3">
                    {sortBy === "downloads" ? (
                      sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3 opacity-30" />
                    )}
                  </div>
                </button>
                <div></div>
              </div>
            )}

            {/* List Container */}
            <div className="flex-1 overflow-y-auto">
              {filteredFiles.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center py-12">
                    <div className="text-lg font-medium mb-2">Файлы не найдены</div>
                    <p className="text-sm text-muted-foreground">Попробуйте изменить фильтры или загрузите новый файл</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 p-2">
                  {filteredFiles.map((file) => (
                    <Card
                      key={file.id}
                      className="p-0 hover:shadow-md transition-all duration-200 hover:border-primary/20 cursor-pointer"
                      onClick={() => setEditingFile(file)}
                    >
                      <div
                        className="grid gap-4 p-4 items-center"
                        style={{gridTemplateColumns: "2.5fr 2fr 1fr 0.7fr 80px 120px"}}
                      >
                        {/* Название */}
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                            <FileText className="h-5 w-5 text-accent" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-sm leading-tight truncate" title={file.name}>
                                {file.name}
                              </p>
                              {file.is_important && (
                                <Badge variant="destructive" className="text-xs">Важно</Badge>
                              )}
                              {!file.is_active && (
                                <Badge variant="secondary" className="text-xs">Неактивен</Badge>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Описание */}
                        <div className="min-w-0">
                          {file.description ? (
                            <p className="text-sm text-muted-foreground line-clamp-2" title={file.description}>
                              {file.description}
                            </p>
                          ) : (
                            <span className="text-xs text-muted-foreground/50">—</span>
                          )}
                        </div>

                        {/* Категория */}
                        <div className="flex justify-center">
                          <Badge variant="outline" className="text-xs">
                            {categories.find((c) => c.id === file.category)?.label || '—'}
                          </Badge>
                        </div>

                        {/* Размер */}
                        <div className="text-sm text-muted-foreground text-center">
                          {formatFileSize(file.file_size || 0)}
                        </div>

                        {/* Скачивания */}
                        <div className="text-sm text-muted-foreground text-center">
                          {file.downloads || 0}
                        </div>

                        {/* Действия */}
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              downloadMutation.mutate(file);
                            }}
                            disabled={isDownloading}
                            title="Скачать"
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setReplacingFile(file);
                            }}
                            title="Заменить файл"
                          >
                            <UploadIcon className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Footer info - always at bottom */}
            <div className="text-xs text-muted-foreground text-center py-2 border-t bg-background" style={{flexShrink: 0}}>
              Показано {filteredFiles.length} из {files.length} файлов
            </div>
          </div>
        )}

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

      {/* Categories Management Dialog */}
      <Dialog open={isCategoriesDialogOpen} onOpenChange={setIsCategoriesDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Управление категориями</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {/* Create/Edit Form */}
            <div className="border rounded-lg p-4 space-y-4">
              <h3 className="font-medium">{editingCategory ? "Редактировать категорию" : "Создать категорию"}</h3>
              <div>
                <Label>Название категории *</Label>
                <Input
                  placeholder="Например: Руководства"
                  value={categoryFormData.label}
                  onChange={(e) => setCategoryFormData({ label: e.target.value })}
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleCategorySubmit} className="bg-primary hover:bg-primary/90 text-white">
                  {editingCategory ? "Обновить" : "Создать"}
                </Button>
                {editingCategory && (
                  <Button variant="outline" onClick={handleCancelCategoryEdit}>
                    Отмена
                  </Button>
                )}
              </div>
            </div>

            {/* Categories List */}
            <div className="space-y-2">
              <h3 className="font-medium">Категории</h3>
              <p className="text-sm text-muted-foreground">Перетаскивайте категории для изменения порядка</p>
              <div className="border rounded-lg overflow-hidden">
                {categories.length === 0 ? (
                  <div className="p-4 text-center text-muted-foreground">Нет категорий</div>
                ) : (
                  <div className="divide-y">
                    {categories.map((category) => (
                      <div
                        key={category.id}
                        draggable
                        onDragStart={() => handleDragStart(category)}
                        onDragOver={(e) => handleDragOver(e, category)}
                        onDragEnd={handleDragEnd}
                        className="flex items-center gap-2 p-3 hover:bg-secondary/30 cursor-move transition-colors"
                      >
                        <GripVertical className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                        <div className="flex-1">
                          <div className="font-medium">{category.label}</div>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEditCategory(category)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              if (confirm(`Удалить категорию "${category.label}"?`)) {
                                deleteCategoryMutation.mutate(category.id);
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      </div>
  );
}
