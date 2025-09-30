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

export default function FilesManagement() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <AdminLayout currentPage="files">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Полезные файлы</h1>
            <p className="text-muted-foreground">Управление базой файлов</p>
          </div>
          <Dialog>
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
                  <Label>Название файла</Label>
                  <Input placeholder="Введите название" />
                </div>
                <div>
                  <Label>Описание</Label>
                  <Textarea placeholder="Краткое описание файла" rows={3} />
                </div>
                <div>
                  <Label>Категория</Label>
                  <Input placeholder="Например: Образование, Проживание" />
                </div>
                <div>
                  <Label>Файл</Label>
                  <div className="border-2 border-dashed rounded-lg p-6 text-center">
                    <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground mb-2">
                      Загрузите PDF файл
                    </p>
                    <Input type="file" className="hidden" id="file-upload" />
                    <Button variant="outline" size="sm" asChild>
                      <label htmlFor="file-upload">Выбрать файл</label>
                    </Button>
                  </div>
                </div>
                <Button className="w-full">Загрузить файл</Button>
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

        <div className="grid gap-4">
          {[
            { title: "Руководство по проживанию в Китае", category: "Проживание", size: "2.5 MB" },
            { title: "Список документов для поступления", category: "Образование", size: "1.2 MB" },
            { title: "Медицинская страховка", category: "Здоровье", size: "800 KB" },
          ].map((file, i) => (
            <Card key={i}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium">{file.title}</p>
                      <div className="flex items-center space-x-3 text-sm text-muted-foreground mt-1">
                        <span>{file.category}</span>
                        <span>•</span>
                        <span>{file.size}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button variant="ghost" size="sm">
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
