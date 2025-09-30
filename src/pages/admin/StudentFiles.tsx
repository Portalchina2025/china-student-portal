import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { 
  FolderOpen, 
  Download, 
  FileText, 
  Search,
  Filter,
  Clock
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUsefulFiles } from "@/hooks/useUsefulFiles";

const CATEGORIES = [
  { id: 'all', name: 'Все файлы' },
  { id: 'guides', name: 'Руководства' },
  { id: 'forms', name: 'Бланки и формы' },
  { id: 'presentations', name: 'Презентации' },
  { id: 'videos', name: 'Видеоматериалы' },
  { id: 'other', name: 'Прочее' }
];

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

export default function StudentFiles() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const [studentName, setStudentName] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"date" | "downloads" | "name">("date");
  
  const { files, loading, downloadFile } = useUsefulFiles();

  useEffect(() => {
    const fetchStudent = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', studentId)
        .single();
      
      if (data) {
        setStudentName(data.full_name);
      }
    };
    
    if (studentId) {
      fetchStudent();
    }
  }, [studentId]);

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

  const totalSize = files.reduce((acc, file) => acc + (file.file_size || 0), 0);
  const totalDownloads = files.reduce((acc, file) => acc + (file.downloads || 0), 0);

  return (
    <Layout
      currentPage="files"
      adminViewMode={{
        studentName,
        onBackToAdmin: () => navigate('/admin/students')
      }}
    >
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
                {CATEGORIES.map((category) => {
                  const count = files.filter(f => 
                    category.id === 'all' || f.category === category.id
                  ).length;
                  
                  return (
                    <div 
                      key={category.id}
                      className={`flex items-center justify-between p-2 rounded-lg hover:bg-secondary/50 cursor-pointer transition-colors ${
                        categoryFilter === category.id ? 'bg-secondary' : ''
                      }`}
                      onClick={() => setCategoryFilter(category.id)}
                    >
                      <span className="text-sm">{category.name}</span>
                      <Badge variant="outline" className="text-xs">
                        {count}
                      </Badge>
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Sort */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Сортировка</CardTitle>
              </CardHeader>
              <CardContent>
                <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date">По дате</SelectItem>
                    <SelectItem value="downloads">По популярности</SelectItem>
                    <SelectItem value="name">По названию</SelectItem>
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            {/* Stats */}
            <Card>
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Всего файлов</span>
                    <span className="font-semibold">{files.length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Общий размер</span>
                    <span className="font-semibold">{formatFileSize(totalSize)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Скачано</span>
                    <span className="font-semibold">{totalDownloads}</span>
                  </div>
                </div>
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
