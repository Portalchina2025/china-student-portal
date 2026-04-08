import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Check,
  Copy,
  Download,
  FileText,
  Filter,
  FolderOpen,
  Search} from "lucide-react";

import { supabase } from "@shared/api/supabase/client";
import type { Tables } from "@shared/api/supabase/types";
import { useToast } from "@shared/hooks/use-toast";
import { Badge } from "@shared/ui/badge";
import { Button } from "@shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@shared/ui/card";
import { Input } from "@shared/ui/input";
import { useUsefulFiles } from "@entities/file";
import { useAdminViewMode } from "@features/admin-view";

type FileCategory = Tables<"file_categories">;

const getFileIcon = () => <FileText className="h-8 w-8 text-accent" />;

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('ru-RU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

export default function UsefulFiles() {
  const adminViewMode = useAdminViewMode();
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"date" | "name">("date");

  const { toast } = useToast();
  const { files, loading, downloadFile } = useUsefulFiles();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyLink = async (file: { id: string; s3_key: string; s3_bucket: string }) => {
    try {
      const { data } = supabase.storage.from(file.s3_bucket).getPublicUrl(file.s3_key);
      if (!data?.publicUrl) throw new Error('Не удалось получить ссылку');
      await navigator.clipboard.writeText(data.publicUrl);
      setCopiedId(file.id);
      setTimeout(() => setCopiedId(null), 2000);
      toast({ title: 'Ссылка скопирована' });
    } catch {
      toast({ title: 'Ошибка', description: 'Не удалось скопировать ссылку', variant: 'destructive' });
    }
  };

  const { data: categories = [] } = useQuery({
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

  const categoriesWithAll = [
    { id: 'all', value: 'all', label: 'Все файлы', display_order: 0 },
    ...categories.map((cat) => ({ id: cat.id, value: cat.id, label: cat.label, display_order: cat.display_order })),
  ];

  const filteredFiles = files
    .filter((file) => {
      const matchesSearch =
        file.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        file.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === "all" || file.category === categoryFilter;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortBy === "date") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      } else {
        return a.name.localeCompare(b.name);
      }
    });

  const importantFiles = filteredFiles.filter(f => f.is_important);
  const regularFiles = filteredFiles.filter(f => !f.is_important);

  return (
    
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0">
          <div>
            <h1 className="text-lg font-bold text-foreground">Полезные файлы</h1>
            <p className="text-muted-foreground mt-1">
              База знаний и материалы для успешного обучения в Китае
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="space-y-6">
            {/* Search */}
            <Card>
              <CardContent className="p-4">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Поиск файлов..." 
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Categories */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center space-x-2">
                  <Filter className="h-4 w-4" />
                  <span>Категории</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {categoriesWithAll.map((category) => {
                  const count = files.filter(f =>
                    category.value === 'all' || f.category === category.value
                  ).length;

                  return (
                    <div
                      key={category.id}
                      className={`flex items-center justify-between p-2 rounded-lg hover:bg-secondary/50 cursor-pointer transition-colors ${
                        categoryFilter === category.value ? 'bg-secondary' : ''
                      }`}
                      onClick={() => setCategoryFilter(category.value)}
                    >
                      <span className="text-sm">{category.label}</span>
                      <Badge variant="outline" className="text-xs">
                        {count}
                      </Badge>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>

          {/* Main content */}
          <div className="lg:col-span-3 space-y-4">
            {loading ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground">Загрузка файлов...</p>
              </div>
            ) : (
              <>
                {/* Important Files */}
                {importantFiles.length > 0 && (
                  <Card className="border-accent/30 bg-accent/5">
                    <CardHeader>
                      <CardTitle className="text-accent">Важные документы</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {importantFiles.map((file) => (
                        <div 
                          key={file.id}
                          className="flex items-center space-x-4 p-3 bg-card rounded-lg border border-accent/20"
                        >
                          <div className="flex-shrink-0">
                            {getFileIcon()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-foreground truncate text-sm">
                              {file.name}
                            </h3>
                            <p className="text-sm text-muted-foreground mt-1">
                              {file.description}
                            </p>
                            <div className="flex items-center space-x-4 mt-2 text-xs text-muted-foreground">
                              <span>Дата загрузки: {formatDate(file.created_at)}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => handleCopyLink(file)}
                              title="Копировать ссылку"
                            >
                              {copiedId === file.id ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                            </Button>
                            <Button 
                              size="sm" 
                              className="bg-accent hover:bg-accent/90"
                              onClick={() => downloadFile(file)}
                            >
                              <Download className="h-4 w-4 mr-1" />
                              Скачать
                            </Button>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* All Files */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <FolderOpen className="h-5 w-5 text-accent" />
                      <span>Все файлы ({regularFiles.length})</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {regularFiles.length === 0 ? (
                      <p className="text-center py-8 text-muted-foreground">
                        Файлы не найдены
                      </p>
                    ) : (
                      regularFiles.map((file) => (
                        <div
                          key={file.id}
                          className="flex items-center space-x-4 p-4 border rounded-lg hover:bg-secondary/30 transition-colors"
                        >
                          <div className="flex-shrink-0">
                            {getFileIcon()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-foreground text-sm">
                              {file.name}
                            </h3>
                            <p className="text-sm text-muted-foreground mt-1">
                              {file.description}
                            </p>
                            <div className="flex items-center space-x-4 mt-2 text-xs text-muted-foreground">
                              <span>Дата загрузки: {formatDate(file.created_at)}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => handleCopyLink(file)}
                              title="Копировать ссылку"
                            >
                              {copiedId === file.id ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => downloadFile(file)}
                            >
                              <Download className="h-4 w-4 mr-1" />
                              Скачать
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </div>
      </div>
    
  );
}
