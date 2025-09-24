import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  FolderOpen, 
  Download, 
  FileText, 
  Image, 
  Video, 
  Upload,
  Search,
  Filter,
  Clock
} from "lucide-react";

const fileCategories = [
  { id: 'all', name: 'Все файлы', count: 24 },
  { id: 'guides', name: 'Руководства', count: 8 },
  { id: 'forms', name: 'Бланки и формы', count: 6 },
  { id: 'presentations', name: 'Презентации', count: 4 },
  { id: 'videos', name: 'Видеоматериалы', count: 3 },
  { id: 'other', name: 'Прочее', count: 3 }
];

const files = [
  {
    id: 1,
    name: 'Полный гид по поступлению в китайские университеты 2025',
    description: 'Подробное руководство по всем этапам поступления, от выбора университета до получения визы',
    category: 'guides',
    type: 'pdf',
    size: '2.4 MB',
    downloads: 1247,
    uploadedAt: '2024-01-15',
    important: true
  },
  {
    id: 2,
    name: 'Образец заполнения визовой анкеты X1',
    description: 'Пример правильного заполнения анкеты для получения студенческой визы в Китай',
    category: 'forms',
    type: 'pdf',
    size: '850 KB',
    downloads: 892,
    uploadedAt: '2024-01-10',
    important: true
  },
  {
    id: 3,
    name: 'Жизнь студента в Китае: презентация',
    description: 'Презентация о студенческой жизни, культуре и традициях китайских университетов',
    category: 'presentations',
    type: 'pptx',
    size: '12.3 MB',
    downloads: 634,
    uploadedAt: '2024-01-08',
    important: false
  },
  {
    id: 4,
    name: 'Как открыть банковский счет в Китае',
    description: 'Пошаговая инструкция по открытию банковского счета для иностранных студентов',
    category: 'guides',
    type: 'pdf',
    size: '1.2 MB',
    downloads: 723,
    uploadedAt: '2024-01-05',
    important: false
  },
  {
    id: 5,
    name: 'Видеоэкскурсия по кампусу Пекинского университета',
    description: 'Виртуальная экскурсия по одному из самых престижных университетов Китая',
    category: 'videos',
    type: 'mp4',
    size: '145 MB',
    downloads: 456,
    uploadedAt: '2024-01-03',
    important: false
  },
  {
    id: 6,
    name: 'Справочник по китайской системе образования',
    description: 'Полная информация о структуре высшего образования в Китае',
    category: 'guides',
    type: 'pdf',
    size: '3.1 MB',
    downloads: 567,
    uploadedAt: '2023-12-28',
    important: true
  }
];

const getFileIcon = (type: string) => {
  switch (type) {
    case 'pdf': return <FileText className="h-8 w-8 text-red-500" />;
    case 'pptx': return <FileText className="h-8 w-8 text-orange-500" />;
    case 'mp4': return <Video className="h-8 w-8 text-blue-500" />;
    case 'jpg':
    case 'png': return <Image className="h-8 w-8 text-green-500" />;
    default: return <FileText className="h-8 w-8 text-muted-foreground" />;
  }
};

const formatFileSize = (size: string) => size;

const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('ru-RU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
};

export default function UsefulFiles() {
  return (
    <Layout currentPage="files">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Полезные файлы</h1>
            <p className="text-muted-foreground mt-1">
              База знаний и материалы для успешного обучения в Китае
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <Button variant="outline" size="sm">
              <Upload className="h-4 w-4 mr-2" />
              Добавить файл
              <Badge variant="secondary" className="ml-2">Admin</Badge>
            </Button>
          </div>
        </div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Sidebar with categories and search */}
          <div className="space-y-6">
            {/* Search */}
            <Card>
              <CardContent className="p-4">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    placeholder="Поиск файлов..." 
                    className="pl-10"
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
                {fileCategories.map((category) => (
                  <div 
                    key={category.id}
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-secondary/50 cursor-pointer transition-colors"
                  >
                    <span className="text-sm">{category.name}</span>
                    <Badge variant="outline" className="text-xs">
                      {category.count}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card>
              <CardContent className="p-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Всего файлов</span>
                    <span className="font-semibold">24</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Общий размер</span>
                    <span className="font-semibold">185 MB</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Скачано</span>
                    <span className="font-semibold">4.2k</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main content area */}
          <div className="lg:col-span-3 space-y-4">
            {/* Important Files Section */}
            <Card className="border-accent/30 bg-accent/5">
              <CardHeader>
                <CardTitle className="text-accent">Важные документы</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {files.filter(f => f.important).map((file) => (
                  <div 
                    key={file.id}
                    className="flex items-center space-x-4 p-3 bg-card rounded-lg border border-accent/20"
                  >
                    <div className="flex-shrink-0">
                      {getFileIcon(file.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-foreground truncate">
                        {file.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        {file.description}
                      </p>
                      <div className="flex items-center space-x-4 mt-2 text-xs text-muted-foreground">
                        <span>{formatFileSize(file.size)}</span>
                        <span>Скачано: {file.downloads}</span>
                        <span>{formatDate(file.uploadedAt)}</span>
                      </div>
                    </div>
                    <Button size="sm" className="bg-accent hover:bg-accent/90">
                      <Download className="h-4 w-4 mr-1" />
                      Скачать
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* All Files */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FolderOpen className="h-5 w-5 text-accent" />
                  <span>Все файлы</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {files.map((file) => (
                  <div 
                    key={file.id}
                    className="flex items-center space-x-4 p-4 border rounded-lg hover:bg-secondary/30 transition-colors"
                  >
                    <div className="flex-shrink-0">
                      {getFileIcon(file.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0 mr-4">
                          <h3 className="font-semibold text-foreground">
                            {file.name}
                            {file.important && (
                              <Badge variant="destructive" className="ml-2 text-xs">
                                Важно
                              </Badge>
                            )}
                          </h3>
                          <p className="text-sm text-muted-foreground mt-1">
                            {file.description}
                          </p>
                        </div>
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4 mr-1" />
                          Скачать
                        </Button>
                      </div>
                      <div className="flex items-center space-x-4 mt-3 text-xs text-muted-foreground">
                        <div className="flex items-center space-x-1">
                          <Clock className="h-3 w-3" />
                          <span>{formatDate(file.uploadedAt)}</span>
                        </div>
                        <span>{formatFileSize(file.size)}</span>
                        <span>Скачано: {file.downloads}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}