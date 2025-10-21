import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Users,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Eye,
  Edit,
  University,
  Download,
  XCircle,
  ArrowRight,
  Plane,
  Building2,
  Car,
  User,
  MessageSquare,
  Trash2,
  Calendar,
  MapPin,
  Settings,
  UserPlus
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { getApplicationStatusInfo, APPLICATION_STATUS_MAP } from "@/lib/applicationStatus";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import ApplicationEditDialog from "@/components/admin/ApplicationEditDialog";
import { EDIT_DIALOG_STYLES } from "@/styles/editDialogStyles";

// Helper для отображения ФИО
const formatFullName = (student: any) => {
  if (!student) return 'Не указано';
  const parts = [student.last_name, student.first_name, student.middle_name].filter(Boolean);
  return parts.join(' ');
};

// Статус информация для заявок на общежитие
const getDormitoryStatusInfo = (status: string) => {
  switch (status) {
    case 'pending':
      return { label: 'На рассмотрении', variant: 'secondary' as const, emoji: '⏳' };
    case 'processing':
      return { label: 'В обработке', variant: 'default' as const, emoji: '🔄' };
    case 'approved':
      return { label: 'Одобрено', variant: 'default' as const, emoji: '✅' };
    case 'completed':
      return { label: 'Заселен', variant: 'default' as const, emoji: '🏠' };
    case 'rejected':
      return { label: 'Отклонено', variant: 'destructive' as const, emoji: '❌' };
    default:
      return { label: status, variant: 'secondary' as const, emoji: '❓' };
  }
};

// Статус информация для заявок на трансфер
const getTransferStatusInfo = (status: string) => {
  switch (status) {
    case 'pending':
      return { label: 'На рассмотрении', variant: 'secondary' as const, emoji: '⏳' };
    case 'processing':
      return { label: 'В обработке', variant: 'default' as const, emoji: '🔄' };
    case 'approved':
      return { label: 'Одобрено', variant: 'default' as const, emoji: '✅' };
    case 'completed':
      return { label: 'Завершено', variant: 'default' as const, emoji: '🏁' };
    case 'rejected':
      return { label: 'Отклонено', variant: 'destructive' as const, emoji: '❌' };
    default:
      return { label: status, variant: 'secondary' as const, emoji: '❓' };
  }
};

// Прогресс по статусу
const getProgressByStatus = (status: string): number => {
  switch (status) {
    case 'pending': return 25;
    case 'processing': return 50;
    case 'approved': return 75;
    case 'completed': return 100;
    case 'rejected': return 0;
    default: return 0;
  }
};

// Шаги процесса оформления визы
const VISA_STEPS = [
  { value: 1, label: 'Сбор документов' },
  { value: 2, label: 'Ожидание одобрения' },
  { value: 3, label: 'Запрос доп. документов' },
  { value: 4, label: 'Подача документов' },
  { value: 5, label: 'Документы в посольстве' },
  { value: 6, label: 'Паспорт получен' },
];

type Application = Tables<"applications"> & {
  profile?: {
    first_name: string;
    last_name: string;
    middle_name: string | null;
  } | null;
  university?: {
    name_en: string;
  } | null;
};

type Student = Tables<"profiles"> & {
  _count?: {
    applications: number;
  };
};

type VisaRequest = Tables<"visa_requests"> & {
  profile?: {
    first_name: string;
    last_name: string;
    email: string;
  } | null;
};

type DormitoryRequest = Tables<"dormitory_requests"> & {
  profile?: {
    first_name: string;
    last_name: string;
    email: string;
  } | null;
  university?: {
    name_en: string;
  } | null;
};

type TransferRequest = Tables<"transfer_requests"> & {
  profile?: {
    first_name: string;
    last_name: string;
    email: string;
  } | null;
};

type ReferralRequest = Tables<"partnership_requests">;

export default function AdminDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [stats, setStats] = useState([
    {
      title: "На рассмотрении",
      value: "0",
      status: "pending" as const,
      icon: APPLICATION_STATUS_MAP.pending.icon,
      color: "text-blue-600"
    },
    {
      title: "Предварительное зачисление",
      value: "0",
      status: "preliminary_admission" as const,
      icon: APPLICATION_STATUS_MAP.preliminary_admission.icon,
      color: "text-green-600"
    },
    {
      title: "Приглашение получено",
      value: "0",
      status: "invitation_received" as const,
      icon: APPLICATION_STATUS_MAP.invitation_received.icon,
      color: "text-green-600"
    },
    {
      title: "Заявка отклонена",
      value: "0",
      status: "rejected" as const,
      icon: APPLICATION_STATUS_MAP.rejected.icon,
      color: "text-red-600"
    }
  ]);
  const [recentApplications, setRecentApplications] = useState<Application[]>([]);
  const [recentStudents, setRecentStudents] = useState<Student[]>([]);
  const [visaRequestsFirstStep, setVisaRequestsFirstStep] = useState<VisaRequest[]>([]);
  const [dormitoryRequestsPending, setDormitoryRequestsPending] = useState<DormitoryRequest[]>([]);
  const [transferRequestsPending, setTransferRequestsPending] = useState<TransferRequest[]>([]);
  const [referralRequestsPending, setReferralRequestsPending] = useState<ReferralRequest[]>([]);
  const [totalApplicationsCount, setTotalApplicationsCount] = useState(0);
  const [totalVisaRequestsCount, setTotalVisaRequestsCount] = useState(0);
  const [totalDormitoryRequestsCount, setTotalDormitoryRequestsCount] = useState(0);
  const [totalTransferRequestsCount, setTotalTransferRequestsCount] = useState(0);
  const [totalReferralRequestsCount, setTotalReferralRequestsCount] = useState(0);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedDormitoryRequest, setSelectedDormitoryRequest] = useState<DormitoryRequest | null>(null);
  const [isDormitoryDialogOpen, setIsDormitoryDialogOpen] = useState(false);
  const [selectedVisaRequest, setSelectedVisaRequest] = useState<VisaRequest | null>(null);
  const [isVisaDialogOpen, setIsVisaDialogOpen] = useState(false);
  const [visaEditForm, setVisaEditForm] = useState<{
    current_step: number;
    city: string;
    preferred_date: string;
  }>({
    current_step: 1,
    city: '',
    preferred_date: ''
  });
  const [selectedTransferRequest, setSelectedTransferRequest] = useState<TransferRequest | null>(null);
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false);

  useEffect(() => {
    fetchStatistics();
    fetchRecentApplications();
    fetchRecentStudents();
    fetchVisaRequestsFirstStep();
    fetchDormitoryRequestsPending();
    fetchTransferRequestsPending();
    fetchReferralRequestsPending();
  }, []);

  const fetchStatistics = async () => {
    const { data: applications } = await supabase
      .from('applications')
      .select('status');

    if (applications) {
      const statusCounts = applications.reduce((acc, app) => {
        acc[app.status] = (acc[app.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      setStats(prev => prev.map(stat => ({
        ...stat,
        value: String(statusCounts[stat.status] || 0)
      })));
    }
  };

  const fetchRecentApplications = async () => {
    // Get current admin ID
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Сначала пытаемся получить заявки студентов, с которыми работал админ
    const { data: activityData } = await supabase
      .from('admin_student_activity')
      .select('student_id, created_at')
      .eq('admin_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);

    if (activityData && activityData.length > 0) {
      // Получаем уникальные ID студентов
      const studentIds = [...new Set(activityData.map(item => item.student_id))];

      // Подсчет общего количества заявок этих студентов
      const { count } = await supabase
        .from('applications')
        .select('*', { count: 'exact', head: true })
        .in('student_id', studentIds);

      setTotalApplicationsCount(count || 0);

      // Загружаем последние заявки этих студентов
      const { data } = await supabase
        .from('applications')
        .select(`
          *,
          profile:profiles!applications_student_id_fkey (
            first_name,
            last_name,
            middle_name
          ),
          university:universities (
            name_en
          )
        `)
        .in('student_id', studentIds)
        .order('created_at', { ascending: false })
        .limit(3);

      if (data) {
        setRecentApplications(data as Application[]);
        return;
      }
    }

    // Если активности нет, загружаем последние 3 созданные заявки
    const { count } = await supabase
      .from('applications')
      .select('*', { count: 'exact', head: true });

    setTotalApplicationsCount(count || 0);

    const { data } = await supabase
      .from('applications')
      .select(`
        *,
        profile:profiles!applications_student_id_fkey (
          first_name,
          last_name,
          middle_name
        ),
        university:universities (
          name_en
        )
      `)
      .order('created_at', { ascending: false })
      .limit(3);

    if (data) {
      setRecentApplications(data as Application[]);
    }
  };

  const fetchRecentStudents = async () => {
    // Get current admin ID
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // First, try to get students this admin has worked with
    const { data: activityData } = await supabase
      .from('admin_student_activity')
      .select(`
        student_id,
        created_at,
        student:profiles!admin_student_activity_student_fkey(*)
      `)
      .eq('admin_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5);

    if (activityData && activityData.length > 0) {
      // Extract unique students from activity
      const uniqueStudents = activityData
        .map(item => item.student)
        .filter((student, index, self) =>
          student && index === self.findIndex(s => s && s.id === student.id)
        );

      setRecentStudents(uniqueStudents as Student[]);
    } else {
      // Fallback: get latest created students
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'student')
        .order('created_at', { ascending: false })
        .limit(5);

      if (data) {
        setRecentStudents(data);
      }
    }
  };

  const fetchVisaRequestsFirstStep = async () => {
    // Подсчет общего количества визовых заявок на шаге 1
    const { count } = await supabase
      .from('visa_requests')
      .select('*', { count: 'exact', head: true })
      .eq('current_step', 1);

    setTotalVisaRequestsCount(count || 0);

    const { data } = await supabase
      .from('visa_requests')
      .select(`
        *,
        profile:profiles!visa_requests_student_id_fkey (
          first_name,
          last_name,
          middle_name,
          email
        )
      `)
      .eq('current_step', 1)
      .order('created_at', { ascending: false })
      .limit(3);

    if (data) {
      setVisaRequestsFirstStep(data as VisaRequest[]);
    }
  };

  const fetchDormitoryRequestsPending = async () => {
    // Подсчет общего количества заявок на общежитие в статусе pending
    const { count } = await supabase
      .from('dormitory_requests')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');

    setTotalDormitoryRequestsCount(count || 0);

    const { data } = await supabase
      .from('dormitory_requests')
      .select(`
        *,
        profile:profiles!dormitory_requests_student_id_fkey (
          first_name,
          last_name,
          middle_name,
          email
        ),
        university:universities (
          name_en
        )
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(3);

    if (data) {
      setDormitoryRequestsPending(data as DormitoryRequest[]);
    }
  };

  const fetchTransferRequestsPending = async () => {
    // Подсчет общего количества заявок на трансфер в статусе pending
    const { count } = await supabase
      .from('transfer_requests')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');

    setTotalTransferRequestsCount(count || 0);

    const { data } = await supabase
      .from('transfer_requests')
      .select(`
        *,
        profile:profiles!transfer_requests_student_id_fkey (
          first_name,
          last_name,
          middle_name,
          email
        )
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(3);

    if (data) {
      setTransferRequestsPending(data as TransferRequest[]);
    }
  };

  const fetchReferralRequestsPending = async () => {
    // Подсчет общего количества реферальных заявок в статусе pending
    const { count } = await supabase
      .from('partnership_requests')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');

    setTotalReferralRequestsCount(count || 0);

    const { data } = await supabase
      .from('partnership_requests')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(3);

    if (data) {
      setReferralRequestsPending(data as ReferralRequest[]);
    }
  };

  const handleApplicationClick = (app: Application) => {
    setSelectedApplication(app);
    setIsDialogOpen(true);
  };

  const handleStudentClick = (studentId: string) => {
    navigate(`/admin/students/${studentId}`);
  };

  const handleVisaRequestClick = (request: VisaRequest) => {
    setSelectedVisaRequest(request);
    setVisaEditForm({
      current_step: request.current_step,
      city: request.city,
      preferred_date: request.preferred_date
    });
    setIsVisaDialogOpen(true);
  };

  const handleDormitoryRequestClick = (request: DormitoryRequest) => {
    setSelectedDormitoryRequest(request);
    setIsDormitoryDialogOpen(true);
  };

  const handleTransferRequestClick = (request: TransferRequest) => {
    setSelectedTransferRequest(request);
    setIsTransferDialogOpen(true);
  };

  const handleUpdateTransferRequest = async () => {
    if (!selectedTransferRequest) return;

    const { error } = await supabase
      .from('transfer_requests')
      .update({
        status: selectedTransferRequest.status,
        university_city: selectedTransferRequest.university_city,
        from_location: selectedTransferRequest.from_location,
        to_location: selectedTransferRequest.to_location,
        preferred_date: selectedTransferRequest.preferred_date,
        comment: selectedTransferRequest.comment,
        enabled_for_student: selectedTransferRequest.enabled_for_student
      })
      .eq('id', selectedTransferRequest.id);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Заявка обновлена" });
      fetchTransferRequestsPending();
    }
  };

  const handleDeleteTransferRequest = async () => {
    if (!selectedTransferRequest) return;

    const { error } = await supabase
      .from('transfer_requests')
      .delete()
      .eq('id', selectedTransferRequest.id);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Заявка удалена" });
      setIsTransferDialogOpen(false);
      setSelectedTransferRequest(null);
      fetchTransferRequestsPending();
    }
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setSelectedApplication(null);
  };

  const handleApplicationUpdate = () => {
    fetchRecentApplications();
    fetchStatistics();
  };

  const handleUpdateDormitoryRequest = async () => {
    if (!selectedDormitoryRequest) return;

    const { error } = await supabase
      .from('dormitory_requests')
      .update({
        status: selectedDormitoryRequest.status,
        room_type: selectedDormitoryRequest.room_type,
        comment: selectedDormitoryRequest.comment,
      })
      .eq('id', selectedDormitoryRequest.id);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Заявка обновлена" });
      setIsDormitoryDialogOpen(false);
      fetchDormitoryRequestsPending();
    }
  };

  const handleDeleteDormitoryRequest = async () => {
    if (!selectedDormitoryRequest || !confirm('Вы уверены, что хотите удалить эту заявку?')) return;

    const { error } = await supabase
      .from('dormitory_requests')
      .delete()
      .eq('id', selectedDormitoryRequest.id);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Заявка удалена" });
      setIsDormitoryDialogOpen(false);
      setSelectedDormitoryRequest(null);
      fetchDormitoryRequestsPending();
    }
  };

  const handleUpdateVisaRequest = async () => {
    if (!selectedVisaRequest) return;

    const { error } = await supabase
      .from('visa_requests')
      .update({
        current_step: visaEditForm.current_step,
        city: visaEditForm.city,
        preferred_date: visaEditForm.preferred_date,
      })
      .eq('id', selectedVisaRequest.id);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Заявка обновлена" });
      setIsVisaDialogOpen(false);
      fetchVisaRequestsFirstStep();
    }
  };

  const handleDeleteVisaRequest = async () => {
    if (!selectedVisaRequest || !confirm('Вы уверены, что хотите удалить эту заявку?')) return;

    const { error } = await supabase
      .from('visa_requests')
      .delete()
      .eq('id', selectedVisaRequest.id);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Заявка удалена" });
      setIsVisaDialogOpen(false);
      setSelectedVisaRequest(null);
      fetchVisaRequestsFirstStep();
    }
  };


  return (
    <AdminLayout currentPage="dashboard">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Панель управления</h1>
          <p className="text-muted-foreground">Обзор системы China Portal</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <Card key={index} className="relative overflow-hidden">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">
                      {stat.title}
                    </p>
                    <p className="text-xl font-bold">{stat.value}</p>
                  </div>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Верхний ряд блоков */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Applications */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="h-5 w-5" />
                <span>Последние заявки в университет</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {recentApplications.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">Заявок пока нет</p>
                ) : (
                  <>
                    {recentApplications.map((app) => {
                      const studentName = app.profile
                        ? `${app.profile.last_name} ${app.profile.first_name}${app.profile.middle_name ? ' ' + app.profile.middle_name : ''}`
                        : 'Неизвестный студент';
                      const universityName = app.university?.name_en || 'Университет не указан';
                      const date = new Date(app.created_at).toLocaleDateString('ru-RU');

                      return (
                        <div
                          key={app.id}
                          className="p-2 rounded-lg border cursor-pointer hover:shadow-md transition-all duration-200 hover:border-primary/20"
                          onClick={() => handleApplicationClick(app)}
                        >
                          <p className="text-sm font-medium truncate">{studentName}</p>
                          <p className="text-xs text-muted-foreground truncate">{universityName}</p>
                          <div className="flex items-center justify-between gap-2 mt-1">
                            <p className="text-xs text-muted-foreground truncate min-w-0">{date}</p>
                            <Badge variant={getApplicationStatusInfo(app.status).variant} className="whitespace-nowrap flex-shrink-0">
                              {getApplicationStatusInfo(app.status).label}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                    {totalApplicationsCount > 3 && (
                      <Button
                        variant="outline"
                        className="w-full justify-center text-sm"
                        onClick={() => navigate('/admin/applications')}
                      >
                        Посмотреть все
                        <ArrowRight className="h-3 w-3 ml-2" />
                      </Button>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Visa Requests */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Plane className="h-5 w-5" />
                <span>Новые заявки на визу</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {visaRequestsFirstStep.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">Заявок на визу нет</p>
                ) : (
                  <>
                    {visaRequestsFirstStep.map((request) => {
                      const studentName = formatFullName(request.profile);
                      const date = new Date(request.created_at).toLocaleDateString('ru-RU');
                      const departureDate = new Date(request.preferred_date).toLocaleDateString('ru-RU');

                      return (
                        <div
                          key={request.id}
                          className="p-2 rounded-lg border cursor-pointer hover:shadow-md transition-all duration-200 hover:border-primary/20"
                          onClick={() => handleVisaRequestClick(request)}
                        >
                          <p className="text-sm font-medium truncate">{studentName}</p>
                          <p className="text-xs text-muted-foreground truncate">{request.city}</p>
                          <div className="flex items-center justify-between gap-2 mt-1">
                            <p className="text-xs text-muted-foreground truncate min-w-0">{departureDate} • {date}</p>
                            <Badge variant="default" className="bg-yellow-500 whitespace-nowrap flex-shrink-0">
                              Сбор документов
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                    {totalVisaRequestsCount > 3 && (
                      <Button
                        variant="outline"
                        className="w-full justify-center text-sm"
                        onClick={() => navigate('/admin/visa')}
                      >
                        Посмотреть все
                        <ArrowRight className="h-3 w-3 ml-2" />
                      </Button>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Средний ряд блоков */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Dormitory Requests */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Building2 className="h-5 w-5" />
                <span>Новые заявки на общежитие</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {dormitoryRequestsPending.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">Заявок на общежитие нет</p>
                ) : (
                  <>
                    {dormitoryRequestsPending.map((request) => {
                      const studentName = formatFullName(request.profile);
                      const universityName = request.university?.name_en || 'Университет не указан';
                      const date = new Date(request.created_at).toLocaleDateString('ru-RU');

                      return (
                        <div
                          key={request.id}
                          className="p-2 rounded-lg border cursor-pointer hover:shadow-md transition-all duration-200 hover:border-primary/20"
                          onClick={() => handleDormitoryRequestClick(request)}
                        >
                          <p className="text-sm font-medium truncate">{studentName}</p>
                          <p className="text-xs text-muted-foreground truncate">{universityName}</p>
                          <div className="flex items-center justify-between gap-2 mt-1">
                            <p className="text-xs text-muted-foreground truncate min-w-0">{date}</p>
                            <Badge variant="secondary" className="whitespace-nowrap flex-shrink-0">
                              На рассмотрении
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                    {totalDormitoryRequestsCount > 3 && (
                      <Button
                        variant="outline"
                        className="w-full justify-center text-sm"
                        onClick={() => navigate('/admin/dormitories')}
                      >
                        Посмотреть все
                        <ArrowRight className="h-3 w-3 ml-2" />
                      </Button>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Transfer Requests */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Car className="h-5 w-5" />
                <span>Заявки на трансфер</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {transferRequestsPending.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">Заявок на трансфер нет</p>
                ) : (
                  <>
                    {transferRequestsPending.map((request) => {
                      const studentName = formatFullName(request.profile);
                      const date = new Date(request.created_at).toLocaleDateString('ru-RU');
                      const transferRoute = `${request.from_location || '?'} → ${request.to_location || '?'}`;

                      return (
                        <div
                          key={request.id}
                          className="p-2 rounded-lg border cursor-pointer hover:shadow-md transition-all duration-200 hover:border-primary/20"
                          onClick={() => handleTransferRequestClick(request)}
                        >
                          <p className="text-sm font-medium truncate">{studentName}</p>
                          <p className="text-xs text-muted-foreground truncate">{transferRoute}</p>
                          <div className="flex items-center justify-between gap-2 mt-1">
                            <p className="text-xs text-muted-foreground truncate min-w-0">{date}</p>
                            <Badge variant="secondary" className="whitespace-nowrap flex-shrink-0">
                              На рассмотрении
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                    {totalTransferRequestsCount > 3 && (
                      <Button
                        variant="outline"
                        className="w-full justify-center text-sm"
                        onClick={() => navigate('/admin/transfers')}
                      >
                        Посмотреть все
                        <ArrowRight className="h-3 w-3 ml-2" />
                      </Button>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Третий ряд блоков */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Referral Requests */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <UserPlus className="h-5 w-5" />
                <span>Заявки из рефералки</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {referralRequestsPending.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">Реферальных заявок нет</p>
                ) : (
                  <>
                    {referralRequestsPending.map((request) => {
                      const date = new Date(request.created_at).toLocaleDateString('ru-RU');
                      const referralInfo = `${request.telegram || '?'} → ${request.friend_telegram || '?'}`;

                      return (
                        <div
                          key={request.id}
                          className="p-2 rounded-lg border cursor-pointer hover:shadow-md transition-all duration-200 hover:border-primary/20"
                          onClick={() => navigate('/admin/referrals')}
                        >
                          <p className="text-sm font-medium truncate">{referralInfo}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {request.phone || '—'} • {request.friend_phone || '—'}
                          </p>
                          <div className="flex items-center justify-between gap-2 mt-1">
                            <p className="text-xs text-muted-foreground truncate min-w-0">{date}</p>
                            <Badge variant="secondary" className="whitespace-nowrap flex-shrink-0">
                              Ожидает
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                    {totalReferralRequestsCount > 3 && (
                      <Button
                        variant="outline"
                        className="w-full justify-center text-sm"
                        onClick={() => navigate('/admin/referrals')}
                      >
                        Посмотреть все
                        <ArrowRight className="h-3 w-3 ml-2" />
                      </Button>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Application Edit Dialog */}
        {selectedApplication && (
          <ApplicationEditDialog
            application={selectedApplication}
            open={isDialogOpen}
            onClose={handleDialogClose}
            onSuccess={handleApplicationUpdate}
          />
        )}

        {/* Dormitory Request Edit Dialog */}
        {selectedDormitoryRequest && (
          <Dialog open={isDormitoryDialogOpen} onOpenChange={setIsDormitoryDialogOpen}>
            <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
              <DialogHeader>
                <DialogTitle>Редактирование заявки на общежитие</DialogTitle>
              </DialogHeader>

              {/* Прокручиваемая область с контентом */}
              <div className={EDIT_DIALOG_STYLES.scrollableArea}>
                {/* КАРТОЧКА 1: Основная информация */}
                <Card className={EDIT_DIALOG_STYLES.card}>
                  <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                    <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                      <FileText className={EDIT_DIALOG_STYLES.icon} />
                      <span>Основная информация</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
                      {/* Левая колонка */}
                      <div className={EDIT_DIALOG_STYLES.verticalStack}>
                        {/* Студент (только для отображения) */}
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Студент</Label>
                          <div className="relative">
                            <User className={EDIT_DIALOG_STYLES.inputIcon} />
                            <Input
                              value={formatFullName(selectedDormitoryRequest.profile)}
                              readOnly
                              className={EDIT_DIALOG_STYLES.inputWithIcon}
                            />
                          </div>
                        </div>

                        {/* Тип комнаты */}
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Тип комнаты</Label>
                          <Input
                            placeholder="Например: 2-местная, 4-местная"
                            value={selectedDormitoryRequest.room_type || ''}
                            onChange={(e) => setSelectedDormitoryRequest({...selectedDormitoryRequest, room_type: e.target.value})}
                            className={EDIT_DIALOG_STYLES.input}
                          />
                        </div>
                      </div>

                      {/* Правая колонка */}
                      <div className={EDIT_DIALOG_STYLES.verticalStack}>
                        {/* Университет (только для отображения) */}
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Университет</Label>
                          <div className="relative">
                            <Building2 className={EDIT_DIALOG_STYLES.inputIcon} />
                            <Input
                              value={selectedDormitoryRequest.university?.name_en || 'Не указано'}
                              readOnly
                              className={EDIT_DIALOG_STYLES.inputWithIcon}
                            />
                          </div>
                        </div>

                        {/* Статус */}
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Статус</Label>
                          <Select
                            value={selectedDormitoryRequest.status}
                            onValueChange={(v) => setSelectedDormitoryRequest({...selectedDormitoryRequest, status: v})}
                          >
                            <SelectTrigger className={EDIT_DIALOG_STYLES.input}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">На рассмотрении</SelectItem>
                              <SelectItem value="processing">В обработке</SelectItem>
                              <SelectItem value="approved">Одобрено</SelectItem>
                              <SelectItem value="completed">Заселен</SelectItem>
                              <SelectItem value="rejected">Отклонено</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>

                    {/* Показывать студенту - на всю ширину */}
                    <div className={EDIT_DIALOG_STYLES.fieldWrapper + " mt-4 pt-4 border-t"}>
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="enabled_for_student"
                          checked={selectedDormitoryRequest.enabled_for_student || false}
                          onChange={(e) => setSelectedDormitoryRequest({...selectedDormitoryRequest, enabled_for_student: e.target.checked})}
                          className="h-4 w-4 rounded border-gray-300"
                        />
                        <Label htmlFor="enabled_for_student" className="text-sm font-medium cursor-pointer">
                          Отображать заявку студенту
                        </Label>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* КАРТОЧКА 2: Прогресс заявки */}
                <Card className={EDIT_DIALOG_STYLES.cardAccentBorder}>
                  <CardContent className={EDIT_DIALOG_STYLES.progressContainer}>
                    <div className={EDIT_DIALOG_STYLES.progressText}>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl" role="img" aria-label="status">
                          {getDormitoryStatusInfo(selectedDormitoryRequest.status).emoji}
                        </span>
                        <div>
                          <span className={EDIT_DIALOG_STYLES.progressLabel}>
                            {getDormitoryStatusInfo(selectedDormitoryRequest.status).label}
                          </span>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Прогресс оформления заявки
                          </p>
                        </div>
                      </div>
                      <span className={EDIT_DIALOG_STYLES.progressValue}>
                        {getProgressByStatus(selectedDormitoryRequest.status)}%
                      </span>
                    </div>
                    <div className={EDIT_DIALOG_STYLES.progressBg}>
                      <div
                        className={EDIT_DIALOG_STYLES.progressFill}
                        style={{ width: `${getProgressByStatus(selectedDormitoryRequest.status)}%` }}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* КАРТОЧКА 3: Комментарий */}
                <Card className={EDIT_DIALOG_STYLES.card}>
                  <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                    <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                      <MessageSquare className={EDIT_DIALOG_STYLES.icon} />
                      <span>Комментарий</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                      <Label className={EDIT_DIALOG_STYLES.label}>Комментарий</Label>
                      <textarea
                        placeholder="Дополнительная информация..."
                        value={selectedDormitoryRequest.comment || ''}
                        onChange={(e) => setSelectedDormitoryRequest({...selectedDormitoryRequest, comment: e.target.value})}
                        className={EDIT_DIALOG_STYLES.textarea}
                        rows={4}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Кнопки действий */}
              <div className={EDIT_DIALOG_STYLES.actionButtons}>
                <Button
                  onClick={handleUpdateDormitoryRequest}
                  className={EDIT_DIALOG_STYLES.primaryButton}
                >
                  Сохранить изменения
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    const confirmText = `Удалить заявку студента ${formatFullName(selectedDormitoryRequest.profile)} в ${selectedDormitoryRequest.university?.name_en}?`;
                    if (window.confirm(confirmText)) {
                      handleDeleteDormitoryRequest();
                    }
                  }}
                  title="Удалить заявку"
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* Visa Request Edit Dialog */}
        {selectedVisaRequest && (
          <Dialog open={isVisaDialogOpen} onOpenChange={setIsVisaDialogOpen}>
            <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
              <DialogHeader>
                <DialogTitle>Заявка на визу</DialogTitle>
              </DialogHeader>

              <div className={EDIT_DIALOG_STYLES.scrollableArea}>
                {/* КАРТОЧКА 1: Информация о заявке */}
                <Card className={EDIT_DIALOG_STYLES.card}>
                  <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                    <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                      <User className={EDIT_DIALOG_STYLES.icon} />
                      <span>Информация о заявке</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={EDIT_DIALOG_STYLES.verticalStack}>
                      <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                        <Label className={EDIT_DIALOG_STYLES.label}>Студент</Label>
                        <Input
                          value={`${selectedVisaRequest.profile?.last_name} ${selectedVisaRequest.profile?.first_name}`}
                          readOnly
                          className="bg-muted/50"
                        />
                      </div>

                      <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                        <Label className={EDIT_DIALOG_STYLES.label}>Email</Label>
                        <Input
                          value={selectedVisaRequest.profile?.email || ''}
                          readOnly
                          className="bg-muted/50"
                        />
                      </div>

                      <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Город подачи</Label>
                          <Input
                            value={visaEditForm.city}
                            onChange={(e) => setVisaEditForm({ ...visaEditForm, city: e.target.value })}
                            className={EDIT_DIALOG_STYLES.input}
                            placeholder="Город"
                          />
                        </div>

                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Дата выезда</Label>
                          <Input
                            type="date"
                            value={visaEditForm.preferred_date}
                            onChange={(e) => setVisaEditForm({ ...visaEditForm, preferred_date: e.target.value })}
                            className={EDIT_DIALOG_STYLES.input}
                          />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* КАРТОЧКА 2: Статус процесса */}
                <Card className={EDIT_DIALOG_STYLES.card}>
                  <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                    <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                      <Settings className={EDIT_DIALOG_STYLES.icon} />
                      <span>Статус процесса оформления</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                      <Label className={EDIT_DIALOG_STYLES.label}>Текущий шаг процесса</Label>
                      <Select
                        value={visaEditForm.current_step.toString()}
                        onValueChange={(value) => setVisaEditForm({ ...visaEditForm, current_step: parseInt(value) })}
                      >
                        <SelectTrigger className={EDIT_DIALOG_STYLES.input}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {VISA_STEPS.map((step) => (
                            <SelectItem key={step.value} value={step.value.toString()}>
                              {step.value}. {step.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground mt-1">
                        Студент увидит актуальный статус процесса в своем личном кабинете
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Кнопки действий */}
              <div className={EDIT_DIALOG_STYLES.actionButtons}>
                <Button className={EDIT_DIALOG_STYLES.primaryButton} onClick={handleUpdateVisaRequest}>
                  Сохранить изменения
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    const confirmText = `Удалить заявку студента ${selectedVisaRequest.profile?.last_name} ${selectedVisaRequest.profile?.first_name}?`;
                    if (window.confirm(confirmText)) {
                      handleDeleteVisaRequest();
                    }
                  }}
                  title="Удалить заявку"
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}

        {/* Dialog редактирования заявки на трансфер */}
        {selectedTransferRequest && (
          <Dialog open={isTransferDialogOpen} onOpenChange={setIsTransferDialogOpen}>
            <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
              <DialogHeader>
                <DialogTitle>Редактирование заявки на трансфер</DialogTitle>
              </DialogHeader>

              <div className={EDIT_DIALOG_STYLES.scrollableArea}>
                {/* КАРТОЧКА 1: Основная информация */}
                <Card className={EDIT_DIALOG_STYLES.card}>
                  <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                    <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                      <FileText className={EDIT_DIALOG_STYLES.icon} />
                      <span>Основная информация</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
                      {/* Левая колонка */}
                      <div className={EDIT_DIALOG_STYLES.verticalStack}>
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Студент</Label>
                          <div className="relative">
                            <User className={EDIT_DIALOG_STYLES.inputIcon} />
                            <Input
                              value={formatFullName(selectedTransferRequest.profile)}
                              readOnly
                              className={EDIT_DIALOG_STYLES.inputWithIcon}
                            />
                          </div>
                        </div>

                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Откуда</Label>
                          <Input
                            placeholder="Место отправления"
                            value={selectedTransferRequest.from_location || ''}
                            onChange={(e) => setSelectedTransferRequest({...selectedTransferRequest, from_location: e.target.value})}
                            className={EDIT_DIALOG_STYLES.input}
                          />
                        </div>

                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Дата трансфера</Label>
                          <Input
                            type="date"
                            value={selectedTransferRequest.preferred_date || ''}
                            onChange={(e) => setSelectedTransferRequest({...selectedTransferRequest, preferred_date: e.target.value})}
                            className={EDIT_DIALOG_STYLES.input}
                          />
                        </div>
                      </div>

                      {/* Правая колонка */}
                      <div className={EDIT_DIALOG_STYLES.verticalStack}>
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Город университета</Label>
                          <div className="relative">
                            <MapPin className={EDIT_DIALOG_STYLES.inputIcon} />
                            <Input
                              value={selectedTransferRequest.university_city || ''}
                              onChange={(e) => setSelectedTransferRequest({...selectedTransferRequest, university_city: e.target.value})}
                              placeholder="Например: Харбин"
                              className={EDIT_DIALOG_STYLES.inputWithIcon}
                            />
                          </div>
                        </div>

                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Куда</Label>
                          <Input
                            placeholder="Место назначения"
                            value={selectedTransferRequest.to_location || ''}
                            onChange={(e) => setSelectedTransferRequest({...selectedTransferRequest, to_location: e.target.value})}
                            className={EDIT_DIALOG_STYLES.input}
                          />
                        </div>

                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Статус</Label>
                          <Select
                            value={selectedTransferRequest.status}
                            onValueChange={(v) => setSelectedTransferRequest({...selectedTransferRequest, status: v})}
                          >
                            <SelectTrigger className={EDIT_DIALOG_STYLES.input}>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">На рассмотрении</SelectItem>
                              <SelectItem value="processing">В обработке</SelectItem>
                              <SelectItem value="approved">Одобрено</SelectItem>
                              <SelectItem value="completed">Завершено</SelectItem>
                              <SelectItem value="rejected">Отклонено</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>

                    <div className={EDIT_DIALOG_STYLES.fieldWrapper + " mt-4 pt-4 border-t"}>
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="enabled_for_student_transfer"
                          checked={selectedTransferRequest.enabled_for_student || false}
                          onChange={(e) => setSelectedTransferRequest({...selectedTransferRequest, enabled_for_student: e.target.checked})}
                          className="h-4 w-4 rounded border-gray-300"
                        />
                        <Label htmlFor="enabled_for_student_transfer" className="text-sm font-medium cursor-pointer">
                          Отображать заявку студенту
                        </Label>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* КАРТОЧКА 2: Прогресс заявки */}
                <Card className={EDIT_DIALOG_STYLES.cardAccentBorder}>
                  <CardContent className={EDIT_DIALOG_STYLES.progressContainer}>
                    <div className={EDIT_DIALOG_STYLES.progressText}>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl" role="img" aria-label="status">
                          {getTransferStatusInfo(selectedTransferRequest.status).emoji}
                        </span>
                        <div>
                          <span className={EDIT_DIALOG_STYLES.progressLabel}>
                            {getTransferStatusInfo(selectedTransferRequest.status).label}
                          </span>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Прогресс оформления заявки
                          </p>
                        </div>
                      </div>
                      <span className={EDIT_DIALOG_STYLES.progressValue}>
                        {getProgressByStatus(selectedTransferRequest.status)}%
                      </span>
                    </div>
                    <div className={EDIT_DIALOG_STYLES.progressBg}>
                      <div
                        className={EDIT_DIALOG_STYLES.progressFill}
                        style={{ width: `${getProgressByStatus(selectedTransferRequest.status)}%` }}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* КАРТОЧКА 3: Комментарий */}
                <Card className={EDIT_DIALOG_STYLES.card}>
                  <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                    <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                      <MessageSquare className={EDIT_DIALOG_STYLES.icon} />
                      <span>Комментарий</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                      <Label className={EDIT_DIALOG_STYLES.label}>Комментарий</Label>
                      <textarea
                        placeholder="Дополнительная информация..."
                        value={selectedTransferRequest.comment || ''}
                        onChange={(e) => setSelectedTransferRequest({...selectedTransferRequest, comment: e.target.value})}
                        className={EDIT_DIALOG_STYLES.textarea}
                        rows={4}
                      />
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Кнопки действий */}
              <div className={EDIT_DIALOG_STYLES.actionButtons}>
                <Button
                  onClick={handleUpdateTransferRequest}
                  className={EDIT_DIALOG_STYLES.primaryButton}
                >
                  Сохранить изменения
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    const confirmText = `Удалить заявку студента ${formatFullName(selectedTransferRequest.profile)} в ${selectedTransferRequest.university_city}?`;
                    if (window.confirm(confirmText)) {
                      handleDeleteTransferRequest();
                    }
                  }}
                  title="Удалить заявку"
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </AdminLayout>
  );
}