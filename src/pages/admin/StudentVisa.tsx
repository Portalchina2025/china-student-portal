import { useParams, useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { 
  Shield, 
  CheckCircle, 
  FileText, 
  Clock, 
  AlertTriangle,
  Download,
  ExternalLink
} from "lucide-react";

const visaSteps = [
  {
    step: 1,
    title: "Подготовка документов",
    description: "Сбор и подготовка всех необходимых документов",
    status: "completed"
  },
  {
    step: 2,
    title: "Заполнение анкеты",
    description: "Заполнение визовой анкеты онлайн",
    status: "current"
  },
  {
    step: 3,
    title: "Запись в консульство",
    description: "Запись на подачу документов",
    status: "pending"
  },
  {
    step: 4,
    title: "Подача документов",
    description: "Подача документов в визовом центре",
    status: "pending"
  },
  {
    step: 5,
    title: "Получение визы",
    description: "Получение готовой визы",
    status: "pending"
  }
];

const requiredDocuments = [
  "Загранпаспорт (действительный не менее 6 месяцев)",
  "Цветное фото 3,5x4,5 см на белом фоне",
  "Заполненная анкета",
  "Приглашение от китайского учебного заведения",
  "Справка об отсутствии судимости",
  "Медицинская справка",
  "Справка о доходах (родителей)",
  "Документы об образовании"
];

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'completed': return <CheckCircle className="h-5 w-5 text-green-500" />;
    case 'current': return <Clock className="h-5 w-5 text-accent" />;
    default: return <div className="w-5 h-5 rounded-full border-2 border-muted-foreground" />;
  }
};

export default function StudentVisa() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const [studentName, setStudentName] = useState("");
  const { user } = useAuth();
  const { toast } = useToast();
  const [city, setCity] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [loading, setLoading] = useState(false);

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

  const handleSubmit = async () => {
    if (!studentId) {
      toast({ title: "Ошибка", description: "ID студента не найден", variant: "destructive" });
      return;
    }
    
    if (!city || !preferredDate) {
      toast({ title: "Ошибка", description: "Заполните все поля", variant: "destructive" });
      return;
    }

    setLoading(true);
    const { error } = await supabase.from('visa_requests').insert({
      student_id: studentId,
      city,
      preferred_date: preferredDate,
      visa_type: 'X1'
    });

    setLoading(false);
    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Заявка на визу отправлена" });
      setCity("");
      setPreferredDate("");
    }
  };

  return (
    <Layout
      currentPage="visa"
      adminViewMode={{
        studentName,
        onBackToAdmin: () => navigate('/admin/students')
      }}
    >
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Оформление визы</h1>
          <p className="text-muted-foreground">
            Полная инструкция по получению студенческой визы в Китай
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Visa Process Timeline */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Shield className="h-5 w-5 text-accent" />
                  <span>Процесс оформления визы</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {visaSteps.map((step, index) => (
                  <div key={step.step} className="flex items-start space-x-4">
                    <div className="flex-shrink-0 flex flex-col items-center">
                      {getStatusIcon(step.status)}
                      {index < visaSteps.length - 1 && (
                        <div className="w-0.5 h-8 bg-muted-foreground/20 mt-2" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-3 mb-1">
                        <h3 className="font-semibold text-foreground">
                          Шаг {step.step}: {step.title}
                        </h3>
                        <Badge variant={
                          step.status === 'completed' ? 'default' :
                          step.status === 'current' ? 'destructive' : 'secondary'
                        }>
                          {step.status === 'completed' ? 'Выполнено' :
                           step.status === 'current' ? 'В процессе' : 'Ожидание'}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{step.description}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Checklist */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FileText className="h-5 w-5 text-accent" />
                  <span>Чек-лист документов</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3">
                  {requiredDocuments.map((doc, index) => (
                    <div key={index} className="flex items-center space-x-3 p-3 rounded-lg border bg-card/50">
                      <div className="flex-shrink-0">
                        <div className="w-5 h-5 rounded border-2 border-muted-foreground" />
                      </div>
                      <span className="text-sm">{doc}</span>
                    </div>
                  ))}
                </div>
                
                <div className="mt-4 p-4 bg-amber-50 rounded-lg border border-amber-200 dark:bg-amber-950/20 dark:border-amber-800">
                  <div className="flex items-start space-x-3">
                    <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-amber-800 dark:text-amber-200">Важно!</h4>
                      <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                        Все документы должны быть нотариально заверены и переведены на китайский язык
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Visa Center Application */}
          <div className="space-y-6">
            <Card className="border-accent/20">
              <CardHeader>
                <CardTitle className="text-accent">Подача через визовый центр</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Упростите процесс подачи документов - доверьте это нашим специалистам
                </p>
                
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="visaType" className="text-sm font-medium">Тип визы</Label>
                    <Input 
                      id="visaType" 
                      value="X1 - Студенческая виза" 
                      readOnly 
                      className="bg-muted/50"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="city" className="text-sm font-medium">Ваш город</Label>
                    <Input 
                      id="city" 
                      placeholder="Выберите город подачи"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="preferredDate" className="text-sm font-medium">Предпочитаемая дата</Label>
                    <Input 
                      id="preferredDate" 
                      type="date"
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                    />
                  </div>
                </div>

                <Button 
                  className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                  onClick={handleSubmit}
                  disabled={loading}
                >
                  {loading ? "Отправка..." : "Подать заявку"}
                </Button>
                
                <div className="text-xs text-muted-foreground space-y-1">
                  <p>• Стоимость услуги: 3000 руб</p>
                  <p>• Срок оформления: 4-7 дней</p>
                  <p>• Включена подача и получение</p>
                </div>
              </CardContent>
            </Card>

            {/* Useful Links */}
            <Card>
              <CardHeader>
                <CardTitle>Полезные ссылки</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" className="w-full justify-between">
                  <span>Официальный сайт визового центра</span>
                  <ExternalLink className="h-4 w-4" />
                </Button>
                
                <Button variant="outline" className="w-full justify-between">
                  <span>Инструкция по заполнению анкеты</span>
                  <Download className="h-4 w-4" />
                </Button>
                
                <Button variant="outline" className="w-full justify-between">
                  <span>Образец визовой анкеты</span>
                  <FileText className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
