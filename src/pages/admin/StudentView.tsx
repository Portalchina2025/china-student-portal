import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState, createContext, useContext } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, Mail, Phone, MapPin, Calendar, FileText, CheckCircle, File, Download } from "lucide-react";
import { useDocuments } from "@/hooks/useDocuments";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// Context для передачи данных студента в компоненты ЛК
const AdminViewContext = createContext<{ profile: StudentProfile | null }>({ profile: null });
export const useAdminViewContext = () => useContext(AdminViewContext);

interface StudentProfile {
  id: string;
  full_name: string;
  email: string;
  phone?: string;
  city?: string;
  birth_date?: string;
  comment?: string;
  status: string;
  progress: number;
  role: 'student' | 'admin';
  created_at: string;
  updated_at: string;
}

export default function StudentView() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const { documents, loading: documentsLoading, fetchDocuments, downloadDocument } = useDocuments(studentId);

  useEffect(() => {
    if (studentId) {
      fetchProfile();
      fetchDocuments();
    }
  }, [studentId]);

  useEffect(() => {
    // Redirect to /profile subroute if on base URL
    if (location.pathname === `/admin/students/${studentId}`) {
      navigate(`/admin/students/${studentId}/profile`, { replace: true });
    }
  }, [location.pathname, studentId, navigate]);

  const fetchProfile = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', studentId)
      .single();

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
      navigate('/admin/students');
    } else {
      setProfile(data);
    }
    setLoading(false);
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'N/A';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU');
  };

  if (loading) {
    return (
      <Layout currentPage="profile">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Загрузка профиля...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout currentPage="profile">
        <div className="text-center py-12">
          <p className="text-muted-foreground">Профиль не найден</p>
        </div>
      </Layout>
    );
  }

  return (
    <AdminViewContext.Provider value={{ profile }}>
      <Layout 
        currentPage="profile"
        adminViewMode={{
          studentName: profile.full_name,
          onBackToAdmin: () => navigate('/admin/students')
        }}
      >
        <StudentProfileContent 
          profile={profile}
          documents={documents}
          documentsLoading={documentsLoading}
          downloadDocument={downloadDocument}
          formatFileSize={formatFileSize}
          formatDate={formatDate}
        />
      </Layout>
    </AdminViewContext.Provider>
  );
}

// Вынесем контент в отдельный компонент
interface StudentProfileContentProps {
  profile: StudentProfile;
  documents: any[];
  documentsLoading: boolean;
  downloadDocument: (doc: any) => void;
  formatFileSize: (bytes?: number) => string;
  formatDate: (dateString: string) => string;
}

function StudentProfileContent({ 
  profile, 
  documents, 
  documentsLoading, 
  downloadDocument, 
  formatFileSize, 
  formatDate 
}: StudentProfileContentProps) {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Профиль абитуриента</h1>
          <p className="text-muted-foreground mt-1">Личная информация и статус заявки</p>
        </div>
        <Badge variant="secondary" className="px-3 py-1">
          <CheckCircle className="h-4 w-4 mr-1" />
          {profile.status === 'active' ? 'Активный' : profile.status}
        </Badge>
      </div>

      {/* Progress Card */}
      <Card className="border-l-4 border-l-accent">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Прогресс оформления</span>
            <span className="text-sm text-muted-foreground">{profile.progress}%</span>
          </div>
          <div className="w-full bg-secondary rounded-full h-2">
            <div 
              className="bg-accent h-2 rounded-full transition-all duration-300" 
              style={{ width: `${profile.progress}%` }}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Personal Information */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2">
              <User className="h-5 w-5 text-accent" />
              <span>Личные данные</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="fullName" className="text-sm font-medium">ФИО</Label>
              <Input 
                id="fullName" 
                value={profile.full_name} 
                readOnly 
                className="bg-muted/50"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">Электронная почта</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input 
                  id="email" 
                  value={profile.email} 
                  readOnly 
                  className="pl-10 bg-muted/50"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="phone" className="text-sm font-medium">Телефон</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input 
                  id="phone" 
                  value={profile.phone || 'Не указан'} 
                  readOnly 
                  className="pl-10 bg-muted/50"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city" className="text-sm font-medium">Город</Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    id="city" 
                    value={profile.city || 'Не указан'} 
                    readOnly 
                    className="pl-10 bg-muted/50"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="birthDate" className="text-sm font-medium">Дата рождения</Label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    id="birthDate" 
                    value={profile.birth_date ? formatDate(profile.birth_date) : 'Не указана'} 
                    readOnly 
                    className="pl-10 bg-muted/50"
                  />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Comments */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2">
              <FileText className="h-5 w-5 text-accent" />
              <span>Комментарий менеджера</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea 
              value={profile.comment || 'Комментарий отсутствует'}
              readOnly
              className="min-h-[200px] bg-muted/50 resize-none"
            />
            <div className="mt-4 text-xs text-muted-foreground">
              Последнее обновление: {formatDate(profile.updated_at)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Documents */}
      <Card className="shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center space-x-2">
            <File className="h-5 w-5 text-accent" />
            <span>Документы</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {documentsLoading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Загрузка документов...</p>
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Документы не загружены</p>
            </div>
          ) : (
            <div className="space-y-3">
              {documents.map((doc) => (
                <div 
                  key={doc.id}
                  className="flex items-center justify-between p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
                      <FileText className="h-5 w-5 text-accent" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{doc.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Загружен {formatDate(doc.uploaded_at)} • {formatFileSize(doc.file_size)}
                      </p>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="hover:bg-accent/10"
                    onClick={() => downloadDocument(doc)}
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Actions */}
      <Card className="bg-gradient-to-r from-accent/10 to-primary/10 border-accent/20">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between space-y-4 md:space-y-0">
            <div>
              <h3 className="font-semibold text-foreground">Нужна помощь?</h3>
              <p className="text-sm text-muted-foreground">
                Свяжитесь с вашим менеджером по любым вопросам
              </p>
            </div>
            <Button variant="outline" className="border-accent text-accent hover:bg-accent hover:text-accent-foreground">
              Связаться с менеджером
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
