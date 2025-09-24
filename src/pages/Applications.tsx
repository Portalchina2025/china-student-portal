import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  FileText, 
  University, 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  Download,
  Upload
} from "lucide-react";

const applications = [
  {
    id: 1,
    university: "Пекинский университет",
    program: "Международная экономика",
    status: "Документы приняты",
    progress: 85,
    statusType: "success",
    deadline: "15 января 2025",
    documents: {
      required: 8,
      uploaded: 7
    }
  },
  {
    id: 2,
    university: "Университет Цинхуа",
    program: "Компьютерные науки",
    status: "Ожидание документов",
    progress: 45,
    statusType: "warning",
    deadline: "20 января 2025",
    documents: {
      required: 9,
      uploaded: 4
    }
  },
  {
    id: 3,
    university: "Шанхайский университет",
    program: "Международный бизнес",
    status: "Подготовка заявки",
    progress: 25,
    statusType: "pending",
    deadline: "25 января 2025",
    documents: {
      required: 7,
      uploaded: 2
    }
  }
];

const requiredDocuments = [
  "Паспорт (нотариально заверенный перевод)",
  "Аттестат о среднем образовании",
  "Справка о академических достижениях",
  "Мотивационное письмо",
  "Рекомендательные письма (2 шт.)",
  "Сертификат владения языком",
  "Медицинская справка",
  "Фотографии 3x4 (6 шт.)",
  "Справка о несудимости"
];

const getStatusIcon = (type: string) => {
  switch (type) {
    case 'success': return <CheckCircle className="h-4 w-4" />;
    case 'warning': return <AlertCircle className="h-4 w-4" />;
    default: return <Clock className="h-4 w-4" />;
  }
};

const getStatusVariant = (type: string) => {
  switch (type) {
    case 'success': return 'default';
    case 'warning': return 'destructive';
    default: return 'secondary';
  }
};

export default function Applications() {
  return (
    <Layout currentPage="applications">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Заявки в университеты</h1>
            <p className="text-muted-foreground mt-1">Отслеживание статуса ваших заявок</p>
          </div>
          <Badge variant="outline" className="px-3 py-1">
            Всего заявок: {applications.length}
          </Badge>
        </div>

        {/* Applications Grid */}
        <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {applications.map((app) => (
            <Card key={app.id} className="shadow-sm hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <University className="h-5 w-5 text-accent" />
                    <CardTitle className="text-lg">{app.university}</CardTitle>
                  </div>
                  <Badge variant={getStatusVariant(app.statusType) as any} className="text-xs">
                    {getStatusIcon(app.statusType)}
                    <span className="ml-1">{app.status}</span>
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">{app.program}</p>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Progress */}
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span>Прогресс подачи</span>
                    <span>{app.progress}%</span>
                  </div>
                  <Progress value={app.progress} className="h-2" />
                </div>

                {/* Documents Status */}
                <div className="bg-secondary/30 rounded-lg p-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">Документы</span>
                    <span className="text-muted-foreground">
                      {app.documents.uploaded}/{app.documents.required}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2 mt-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1 bg-background rounded-full h-1.5">
                      <div 
                        className="bg-accent h-1.5 rounded-full transition-all duration-300"
                        style={{ 
                          width: `${(app.documents.uploaded / app.documents.required) * 100}%` 
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Deadline */}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Дедлайн:</span>
                  <span className="font-medium">{app.deadline}</span>
                </div>

                {/* Actions */}
                <div className="flex space-x-2 pt-2">
                  <Button variant="outline" size="sm" className="flex-1">
                    <FileText className="h-3 w-3 mr-1" />
                    Детали
                  </Button>
                  <Button variant="ghost" size="sm">
                    <Download className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Required Documents */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <FileText className="h-5 w-5 text-accent" />
              <span>Необходимые документы</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
              {requiredDocuments.map((doc, index) => (
                <div 
                  key={index}
                  className="flex items-center space-x-3 p-3 rounded-lg border bg-card/50 hover:bg-card transition-colors"
                >
                  <div className="flex-shrink-0">
                    <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-xs font-medium">
                      {index + 1}
                    </div>
                  </div>
                  <span className="text-sm">{doc}</span>
                </div>
              ))}
            </div>
            
            <div className="mt-6 p-4 bg-accent/10 rounded-lg border border-accent/20">
              <div className="flex items-start space-x-3">
                <Upload className="h-5 w-5 text-accent mt-0.5" />
                <div>
                  <h4 className="font-medium text-accent">Загрузка документов</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    Документы загружает специалист отдела сопровождения. 
                    При возникновении вопросов обратитесь к вашему менеджеру.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}