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
  Download
} from "lucide-react";
import { useApplications } from "@/hooks/useApplications";
import { useParams } from "react-router-dom";
import { useAdminViewMode } from "@/hooks/useAdminViewMode";

const getStatusIcon = (type: string) => {
  switch (type) {
    case 'approved': return <CheckCircle className="h-4 w-4" />;
    case 'pending': return <AlertCircle className="h-4 w-4" />;
    default: return <Clock className="h-4 w-4" />;
  }
};

const getStatusVariant = (status: string) => {
  switch (status) {
    case 'approved':
    case 'documents_accepted': return 'default';
    case 'rejected': return 'destructive';
    default: return 'secondary';
  }
};

const getStatusLabel = (status: string) => {
  const labels: Record<string, string> = {
    'pending': 'На рассмотрении',
    'review': 'На проверке',
    'approved': 'Одобрено',
    'rejected': 'Отклонено',
    'documents_received': 'Документы получены',
    'documents_accepted': 'Документы приняты'
  };
  return labels[status] || status;
};

export default function Applications() {
  const { studentId } = useParams(); // Для админа, который просматривает заявки студента
  const { applications, loading } = useApplications(studentId);
  const adminViewMode = useAdminViewMode();

  if (loading) {
    return (
      <Layout adminViewMode={adminViewMode || undefined}>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Загрузка заявок...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout adminViewMode={adminViewMode || undefined}>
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

        {applications.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <University className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">У вас пока нет заявок в университеты</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Applications Grid */}
            <div className="grid lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {applications.map((app) => (
                <Card key={app.id} className="shadow-sm hover:shadow-md transition-shadow">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-2">
                        <University className="h-5 w-5 text-accent" />
                        <CardTitle className="text-lg">{app.university?.name_en || 'Университет'}</CardTitle>
                      </div>
                      <Badge variant={getStatusVariant(app.status) as any} className="text-xs">
                        {getStatusIcon(app.status)}
                        <span className="ml-1">{getStatusLabel(app.status)}</span>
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

                    {/* Deadline */}
                    {app.deadline && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Дедлайн:</span>
                        <span className="font-medium">{new Date(app.deadline).toLocaleDateString('ru-RU')}</span>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="flex space-x-2 pt-2">
                      <Button variant="outline" size="sm" className="flex-1">
                        <FileText className="h-3 w-3 mr-1" />
                        Детали
                      </Button>
                      <Button variant="ghost" size="sm">
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
