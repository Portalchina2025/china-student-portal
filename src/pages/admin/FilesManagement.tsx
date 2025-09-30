import { useState } from "react";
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
import { Plus, Search, FileText, Download, Trash2, Upload } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useUsefulFiles } from "@/hooks/useUsefulFiles";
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

const CATEGORIES = [
  { value: "guides", label: "Руководства" },
  { value: "forms", label: "Бланки и формы" },
  { value: "presentations", label: "Презентации" },
  { value: "videos", label: "Видеоматериалы" },
  { value: "other", label: "Прочее" },
];

export default function FilesManagement() {
  const [searchQuery, setSearchQuery] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "guides",
    isImportant: false,
  });

  const { files, loading, uploading, uploadFile, downloadFile, deleteFile } =
    useUsefulFiles();

  const handleSubmit = async () => {
    if (!file || !formData.name) return;

    await uploadFile(
      file,
      formData.name,
      formData.description,
      formData.category,
      formData.isImportant
    );

    // Reset form
    setFile(null);
    setFormData({
      name: "",
      description: "",
      category: "guides",
      isImportant: false,
    });
    setIsDialogOpen(false);
  };

  const filteredFiles = files.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return "N/A";
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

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
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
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
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.mp4"
                  />
                  {file && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Выбран: {file.name} (
                      {(file.size / 1024 / 1024).toFixed(2)} MB)
                    </p>
                  )}
                </div>
                <Button
                  className="w-full"
                  onClick={handleSubmit}
                  disabled={!file || !formData.name || uploading}
                >
                  {uploading ? "Загрузка..." : "Загрузить файл"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Поиск файлов..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>

        {loading ? (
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
              filteredFiles.map((fileData) => (
                <Card key={fileData.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-4">
                        <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                          <FileText className="h-6 w-6 text-accent" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-lg">
                              {fileData.name}
                            </CardTitle>
                            {fileData.is_important && (
                              <span className="px-2 py-1 bg-destructive/10 text-destructive text-xs rounded">
                                Важно
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-1">
                            {fileData.description}
                          </p>
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            <span>Категория: {fileData.category}</span>
                            <span>{formatFileSize(fileData.file_size)}</span>
                            <span>Скачиваний: {fileData.downloads}</span>
                            <span>
                              {new Date(fileData.created_at).toLocaleDateString(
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
                          onClick={() => downloadFile(fileData)}
                        >
                          <Download className="h-4 w-4" />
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
                                Файл <strong>{fileData.name}</strong> будет удален
                                навсегда. Это действие нельзя отменить.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Отмена</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() =>
                                  deleteFile(fileData.id, fileData.s3_key)
                                }
                                className="bg-destructive hover:bg-destructive/90"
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
    </AdminLayout>
  );
}
