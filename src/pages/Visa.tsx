import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useParams } from "react-router-dom";
import { useAdminViewMode } from "@/hooks/useAdminViewMode";
import {
  Shield,
  CheckCircle,
  Clock,
  Info,
  Download,
  FileText
} from "lucide-react";
import { getVisaNotification, getEntityLink } from "@/utils/notificationTemplates";

interface VisaSettings {
  cost: number;
  processing_time: string;
  included_services: string;
  parent_visa_contact: string;
  instruction_url: string;
}

const getVisaSteps = (currentStep: number) => [
  {
    step: 1,
    title: "Сбор документов",
    description: "Сбор и подготовка всех необходимых документов на визу",
    status: currentStep > 1 ? "completed" : currentStep === 1 ? "current" : "pending"
  },
  {
    step: 2,
    title: "Ожидание одобрения",
    description: "Документы в электронном виде переданы в Посольство на рассмотрение",
    status: currentStep > 2 ? "completed" : currentStep === 2 ? "current" : "pending"
  },
  {
    step: 3,
    title: "Запрос доп. документов",
    description: "Ожидание предоставления дополнительных документов Посольству для визы",
    status: currentStep > 3 ? "completed" : currentStep === 3 ? "current" : "pending"
  },
  {
    step: 4,
    title: "Подача документов",
    description: "Получено электронное подтверждение документов, требуется подать оригиналы документов в Посольство",
    status: currentStep > 4 ? "completed" : currentStep === 4 ? "current" : "pending"
  },
  {
    step: 5,
    title: "Документы в посольстве",
    description: "Документы переданы в Посольство на рассмотрение",
    status: currentStep > 5 ? "completed" : currentStep === 5 ? "current" : "pending"
  },
  {
    step: 6,
    title: "Паспорт получен",
    description: "Загранпаспорт готов к получению",
    status: currentStep >= 6 ? "completed" : "pending"
  }
];

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'completed': return <CheckCircle className="h-5 w-5 text-green-500" />;
    case 'current': return <Clock className="h-5 w-5 text-yellow-500" />;
    default: return <div className="w-5 h-5 rounded-full border-2 border-gray-400" />;
  }
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'completed': return { variant: 'default' as const, label: 'Выполнено', className: 'bg-green-500' };
    case 'current': return { variant: 'default' as const, label: 'В процессе', className: 'bg-yellow-500' };
    default: return { variant: 'secondary' as const, label: 'Ожидание', className: 'bg-gray-400' };
  }
};

export default function Visa() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { studentId } = useParams(); // Для админа, который просматривает визу студента
  const effectiveUserId = studentId || user?.id; // Используем studentId если админ, иначе текущего user
  const adminViewMode = useAdminViewMode();
  const [city, setCity] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasVisaRequest, setHasVisaRequest] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [visaSettings, setVisaSettings] = useState<VisaSettings>({
    cost: 20000,
    processing_time: '5-7 рабочих дней',
    included_services: 'Включены сборы, подача и получение',
    parent_visa_contact: '@admin',
    instruction_url: ''
  });

  useEffect(() => {
    fetchVisaSettings();
    checkExistingRequest();
  }, [effectiveUserId]);

  const fetchVisaSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('visa_settings')
        .select('*')
        .limit(1)
        .single();

      if (error) throw error;
      if (data) setVisaSettings(data);
    } catch (error) {
      console.error('Error fetching visa settings:', error);
    }
  };

  const checkExistingRequest = async () => {
    if (!effectiveUserId) return;

    try {
      const { data, error } = await supabase
        .from('visa_requests')
        .select('id, current_step')
        .eq('student_id', effectiveUserId)
        .limit(1)
        .single();

      if (!error && data) {
        setHasVisaRequest(true);
        setCurrentStep(data.current_step || 1);
      }
    } catch (error) {
      // No request found - that's ok
      setHasVisaRequest(false);
    }
  };

  const handleSubmit = async () => {
    if (!effectiveUserId) {
      toast({ title: "Ошибка", description: "Необходимо войти в систему", variant: "destructive" });
      return;
    }

    if (hasVisaRequest) {
      toast({ title: "Информация", description: "Вы уже подали заявку на визу", variant: "default" });
      return;
    }

    if (!city || !departureDate) {
      toast({ title: "Ошибка", description: "Заполните все поля", variant: "destructive" });
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.from('visa_requests').insert({
      student_id: effectiveUserId,
      city,
      preferred_date: departureDate,
      visa_type: 'X1',
      current_step: 1
    }).select('id').single();

    setLoading(false);
    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      // Send notification about new visa request
      const notification = getVisaNotification(1);
      const link = getEntityLink("visa");

      try {
        await supabase.functions.invoke("send-notification", {
          body: {
            user_id: effectiveUserId,
            entity_type: "visa",
            entity_id: data.id,
            title: notification.title,
            message: notification.message,
            link: link,
          },
        });
      } catch (notificationError) {
        console.error("Failed to send visa notification:", notificationError);
        // Don't block the creation if notification fails
      }

      toast({ title: "Успешно", description: "Заявка на визу отправлена" });
      setHasVisaRequest(true);
      setCity("");
      setDepartureDate("");
    }
  };

  return (
    <Layout adminViewMode={adminViewMode || undefined}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Оформление визы</h1>
          <p className="text-muted-foreground">
            Полная инструкция по получению студенческой визы в Китай
          </p>
        </div>

        {/* Visa Center Application - Horizontal */}
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card className="border-accent/20 h-full">
              <CardHeader>
                <CardTitle className="text-accent">Заявка на получение студенческой визы</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6 flex flex-col h-full">
                  <p className="text-sm text-muted-foreground">
                    Упростите процесс подачи документов - доверьте это нашим специалистам
                  </p>

                  <div className="grid md:grid-cols-2 gap-6 flex-1">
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
                      <Label htmlFor="departureDate" className="text-sm font-medium">Предполагаемая дата выезда</Label>
                      <Input
                        id="departureDate"
                        type="date"
                        value={departureDate}
                        onChange={(e) => setDepartureDate(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Условия услуги */}
                  <div className="space-y-2 pt-2 border-t">
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground text-xs">Стоимость услуги</p>
                        <p className="font-semibold">{visaSettings.cost.toLocaleString('ru-RU')} ₽</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">Срок оформления</p>
                        <p className="font-semibold">{visaSettings.processing_time}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground text-xs">Что включено</p>
                        <p className="font-semibold">{visaSettings.included_services}</p>
                      </div>
                    </div>
                  </div>

                  <Button
                    className="w-full bg-accent hover:bg-accent/90 text-accent-foreground mt-auto"
                    onClick={handleSubmit}
                    disabled={loading || hasVisaRequest}
                  >
                    {loading ? "Отправка..." : hasVisaRequest ? "Заявка подана, следите за процессом оформления" : "Подать заявку"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Parent Visa & Instruction */}
          <div className="flex flex-col gap-6">
            {/* Parent Visa Info Card */}
            <Card className="border-blue-200 bg-blue-50/50 dark:bg-blue-950/20 dark:border-blue-800">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-blue-900 dark:text-blue-100">
                  <Info className="h-5 w-5" />
                  <span>Виза для родителя</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  Если с вами хочет поехать родитель и ему нужна виза - обращайтесь к{' '}
                  <span className="font-semibold">{visaSettings.parent_visa_contact}</span>
                </p>
              </CardContent>
            </Card>

            {/* Instruction Card - выравнивается по низу */}
            <Card className="border-green-200 bg-green-50/50 dark:bg-green-950/20 dark:border-green-800 mt-auto">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-900 dark:text-green-100">
                  <FileText className="h-5 w-5" />
                  <span>Пошаговая инструкция</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-green-800 dark:text-green-200">
                  Инструкция по самостоятельной подаче документов на визу в Посольство
                </p>
                {visaSettings.instruction_url && (
                  <Button
                    variant="outline"
                    className="w-full border-green-600 text-green-700 hover:bg-green-100 dark:border-green-700 dark:text-green-300 dark:hover:bg-green-900"
                    onClick={() => window.open(visaSettings.instruction_url, '_blank')}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Скачать инструкцию
                  </Button>
                )}
                {!visaSettings.instruction_url && (
                  <p className="text-xs text-green-700 dark:text-green-300">
                    Инструкция скоро будет доступна
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Visa Process Timeline - показываем только если заявка подана */}
        {hasVisaRequest && (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Shield className="h-5 w-5 text-accent" />
                    <span>Процесс оформления визы</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {getVisaSteps(currentStep).map((step, index) => (
                    <div key={step.step} className="flex items-start space-x-4">
                      <div className="flex-shrink-0 flex flex-col items-center">
                        {getStatusIcon(step.status)}
                        {index < getVisaSteps(currentStep).length - 1 && (
                          <div className="w-0.5 h-8 bg-muted-foreground/20 mt-2" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-3 mb-1">
                          <h3 className="font-semibold text-foreground">
                            Шаг {step.step}: {step.title}
                          </h3>
                          <Badge
                            variant={getStatusBadge(step.status).variant}
                            className={getStatusBadge(step.status).className}
                          >
                            {getStatusBadge(step.status).label}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{step.description}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}