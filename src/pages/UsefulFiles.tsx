import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  FolderOpen,
  Download,
  FileText,
  Search,
  Filter,
  Clock
} from "lucide-react";
import { useUsefulFiles } from "@/hooks/useUsefulFiles";
import { useAdminViewMode } from "@/hooks/useAdminViewMode";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type FileCategory = Tables<"file_categories">;

const getFileIcon = () => <FileText className="h-8 w-8 text-accent" />;

const formatFileSize = (bytes: number | null) => {
  if (!bytes) return 'N/A';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(2)} MB`;
};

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
  const [sortBy, setSortBy] = useState<"date" | "downloads" | "name">("date");

  const { files, loading, downloadFile } = useUsefulFiles();

  // Fetch categories from database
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

  // Prepare categories with "all" option
  const categoriesWithAll = [
    { id: 'all', value: 'all', label: 'Все файлы', display_order: 0 },
    ...categories.map((cat) => ({ id: cat.id, value: cat.id, label: cat.label, display_order: cat.display_order })),
  ];

  // Filter and sort files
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
      } else if (sortBy === "downloads") {
        return (b.downloads || 0) - (a.downloads || 0);
      } else {
        return a.name.localeCompare(b.name);
      }
    });

  const importantFiles = filteredFiles.filter(f => f.is_important);
  const regularFiles = filteredFiles.filter(f => !f.is_important);

  return (
    <Layout adminViewMode={adminViewMode || undefined}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Полезные файлы</h1>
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
                <CardTitle className="flex items-center space-x-2 text-base">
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
                            <h3 className="font-semibold text-foreground truncate">
                              {file.name}
                            </h3>
                            <p className="text-sm text-muted-foreground mt-1">
                              {file.description}
                            </p>
                            <div className="flex items-center space-x-4 mt-2 text-xs text-muted-foreground">
                              <span>{formatFileSize(file.file_size)}</span>
                              <span>Скачано: {file.downloads}</span>
                              <span>{formatDate(file.created_at)}</span>
                            </div>
                          </div>
                          <Button 
                            size="sm" 
                            className="bg-accent hover:bg-accent/90"
                            onClick={() => downloadFile(file)}
                          >
                            <Download className="h-4 w-4 mr-1" />
                            Скачать
                          </Button>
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
                            <div className="flex items-start justify-between">
                              <div className="flex-1 min-w-0 mr-4">
                                <h3 className="font-semibold text-foreground">
                                  {file.name}
                                </h3>
                                <p className="text-sm text-muted-foreground mt-1">
                                  {file.description}
                                </p>
                              </div>
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => downloadFile(file)}
                              >
                                <Download className="h-4 w-4 mr-1" />
                                Скачать
                              </Button>
                            </div>
                            <div className="flex items-center space-x-4 mt-3 text-xs text-muted-foreground">
                              <div className="flex items-center space-x-1">
                                <Clock className="h-3 w-3" />
                                <span>{formatDate(file.created_at)}</span>
                              </div>
                              <span>{formatFileSize(file.file_size)}</span>
                              <span>Скачано: {file.downloads}</span>
                            </div>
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
    </Layout>
  );
}
