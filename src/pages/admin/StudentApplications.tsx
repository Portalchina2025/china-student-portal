import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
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
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Application {
  id: string;
  student_id: string;
  university_id: string;
  program: string;
  status: string;
  priority: string;
  progress: number;
  deadline?: string;
  submitted_at: string;
  manager_comment?: string;
  university?: {
    name: string;
  };
}

interface StudentProfile {
  full_name: string;
}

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

export default function StudentApplications() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (studentId) {
      fetchData();
    }
  }, [studentId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', studentId)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);

      // Fetch applications
      const { data: appsData, error: appsError } = await supabase
        .from('applications')
        .select(`
          *,
          university:universities(name)
        `)
        .eq('student_id', studentId)
        .order('created_at', { ascending: false });

      if (appsError) throw appsError;
      setApplications(appsData || []);
    } catch (error: any) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout currentPage="applications" adminViewMode={{ studentName: '', onBackToAdmin: () => navigate('/admin/students') }}>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Загрузка заявок...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!profile) {
    return null;
  }

  return (
    <Layout 
      currentPage="applications"
      adminViewMode={{
        studentName: profile.full_name,
        onBackToAdmin: () => navigate('/admin/students')
      }}
    >
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Заявки в университеты</h1>
            <p className="text-muted-foreground mt-1">Отслеживание статуса заявок студента</p>
          </div>
          <Badge variant="outline" className="px-3 py-1">
            Всего заявок: {applications.length}
          </Badge>
        </div>

        {applications.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <University className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">У студента пока нет заявок в университеты</p>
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
                        <CardTitle className="text-lg">{app.university?.name || 'Университет'}</CardTitle>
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
          </>
        )}
      </div>
    </Layout>
  );
}
