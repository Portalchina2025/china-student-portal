import { useState, useEffect, useRef } from "react";
import { Button } from "@shared/ui/button";
import { Plus, Eye, Check, Upload, Download, Trash2, User, Mail as MailIcon, Phone as PhoneIcon, MapPin as MapPinIcon, Calendar, FileText, Plane, Settings as SettingsIcon, GraduationCap, University as UniversityIcon, MessageSquare, Banknote, Home, Car, Building2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@shared/api/supabase/client";
import { useToast } from "@shared/hooks/use-toast";
import { DataTable, Column } from "@shared/ui/data-table/DataTable";
import { Mail, Phone } from "lucide-react";
import { recordAdminStudentActivity } from "@shared/lib/adminActivity";
import { logAdminActivity } from "@shared/lib/activityLog";
import { getApplicationStatusInfo, getProgressByStatus } from "@shared/lib/applicationStatus";
import { getVisaNotification, getEntityLink } from "@shared/lib/notificationTemplates";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@shared/ui/dialog";
import { Label } from "@shared/ui/label";
import { Input } from "@shared/ui/input";
import { Textarea } from "@shared/ui/textarea";
import { useDocuments } from "@entities/document/model/useDocuments";
import { DocumentUploadDialog } from "@features/document-upload/ui/DocumentUploadDialog";
import { Badge } from "@shared/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@shared/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@shared/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@shared/ui/tooltip";

const requiredDocuments = [
  { type: 'passport', label: "Загран. паспорт", multiple: false },
  { type: 'certificate', label: "Аттестат", multiple: false },
  { type: 'study_reference', label: "Справка об обучении", multiple: false },
  { type: 'criminal_record', label: "Справка о несудимости", multiple: false },
  { type: 'photo', label: "Фотография 3х4", multiple: false },
  { type: 'medical', label: "Медицинская справка", multiple: false },
  { type: 'language_cert', label: "Сертификат о владении языком", multiple: false },
  { type: 'recommendation', label: "Рекомендательные письма", multiple: true },
  { type: 'motivation_letter', label: "Мотивационное письмо", multiple: false },
  { type: 'portfolio', label: "Портфолио", multiple: true }
];

const VISA_STEPS = [
  { value: 1, label: 'Сбор документов' },
  { value: 2, label: 'Ожидание одобрения' },
  { value: 3, label: 'Запрос доп. документов' },
  { value: 4, label: 'Подача документов' },
  { value: 5, label: 'Документы в посольстве' },
  { value: 6, label: 'Паспорт получен' },
];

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

const getDormitoryTransferProgressByStatus = (status: string): number => {
  switch (status) {
    case 'pending': return 25;
    case 'processing': return 50;
    case 'approved': return 75;
    case 'completed': return 100;
    case 'rejected': return 0;
    default: return 0;
  }
};

interface VisaRequest {
  id: string;
  city: string;
  preferred_date: string;
  current_step: number;
  created_at: string;
}

interface Application {
  id: string;
  student_id: string;
  university_id: string;
  program: string;
  status: string;
  progress: number;
  university_expenses?: string | null;
  manager_comment?: string | null;
  created_at: string;
  university?: {
    name_en: string;
  } | null;
}

interface DormitoryRequest {
  id: string;
  student_id: string;
  university_id: string;
  room_type: string | null;
  status: string;
  comment: string | null;
  enabled_for_student: boolean;
  created_at: string;
  university?: {
    name_en: string;
  } | null;
}

interface TransferRequest {
  id: string;
  student_id: string;
  from_location: string | null;
  to_location: string | null;
  university_city: string | null;
  preferred_date: string | null;
  status: string;
  comment: string | null;
  enabled_for_student: boolean;
  created_at: string;
}

interface Student {
  id: string;
  first_name: string;
  last_name: string;
  middle_name?: string | null;
  email: string;
  phone?: string | null;
  city?: string | null;
  country?: string | null;
  birth_date?: string | null;
  comment?: string | null;
  transfer_enabled?: boolean;
  dormitory_enabled?: boolean;
  progress: number;
  created_at: string;
}

export default function AdminStudents() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [originalStudent, setOriginalStudent] = useState<Student | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [preselectedDocumentType, setPreselectedDocumentType] = useState<string>("");
  const menuRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const [visaRequest, setVisaRequest] = useState<VisaRequest | null>(null);
  const [visaFormData, setVisaFormData] = useState<{ city: string; preferred_date: string; current_step: number }>({ city: '', preferred_date: '', current_step: 1 });
  const [studentVisas, setStudentVisas] = useState<Map<string, VisaRequest>>(new Map());
  const [studentDormitories, setStudentDormitories] = useState<Map<string, DormitoryRequest>>(new Map());
  const [studentTransfers, setStudentTransfers] = useState<Map<string, TransferRequest>>(new Map());
  const [studentApplications, setStudentApplications] = useState<Application[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [dormitoryRequest, setDormitoryRequest] = useState<DormitoryRequest | null>(null);
  const [transferRequest, setTransferRequest] = useState<TransferRequest | null>(null);
  const [isApplicationDialogOpen, setIsApplicationDialogOpen] = useState(false);
  const [isDormitoryDialogOpen, setIsDormitoryDialogOpen] = useState(false);
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false);
  const [selectedDormitory, setSelectedDormitory] = useState<DormitoryRequest | null>(null);
  const [selectedTransfer, setSelectedTransfer] = useState<TransferRequest | null>(null);
  const [allStudentApplications, setAllStudentApplications] = useState<Map<string, Application[]>>(new Map());

  // Create student form
  const [newStudent, setNewStudent] = useState({
    email: "",
    first_name: "",
    last_name: "",
  });

  // Documents hook - загружается только для выбранного студента
  const {
    documents: studentDocuments,
    loading: documentsLoading,
    fetchDocuments,
    uploadDocument,
    downloadDocument,
    deleteDocument,
    uploading,
  } = useDocuments(selectedStudent?.id);

  useEffect(() => {
    fetchStudents();
  }, []);

  // Загрузка документов при выборе студента
  useEffect(() => {
    if (selectedStudent?.id) {
      fetchDocuments();
      fetchVisaRequest();
      fetchApplications();
      fetchDormitoryRequest();
      fetchTransferRequest();
    }
  }, [selectedStudent?.id]);

  // Загрузка заявок студента
  const fetchApplications = async () => {
    if (!selectedStudent?.id) return;

    try {
      const { data, error } = await supabase
        .from('applications')
        .select(`
          *,
          university:universities(name_en)
        `)
        .eq('student_id', selectedStudent.id)
        .order('created_at', { ascending: false });

      if (!error && data) {
        setStudentApplications(data);
      } else {
        setStudentApplications([]);
      }
    } catch (error) {
      setStudentApplications([]);
    }
  };

  // Загрузка визовой заявки студента
  const fetchVisaRequest = async () => {
    if (!selectedStudent?.id) return;

    try {
      const { data, error } = await supabase
        .from('visa_requests')
        .select('*')
        .eq('student_id', selectedStudent.id)
        .single();

      if (!error && data) {
        setVisaRequest(data);
        setVisaFormData({
          city: data.city,
          preferred_date: data.preferred_date,
          current_step: data.current_step,
        });
      } else {
        setVisaRequest(null);
        setVisaFormData({ city: '', preferred_date: '', current_step: 1 });
      }
    } catch (error) {
      setVisaRequest(null);
      setVisaFormData({ city: '', preferred_date: '', current_step: 1 });
    }
  };

  // Загрузка заявки на общежитие
  const fetchDormitoryRequest = async () => {
    if (!selectedStudent?.id) return;

    try {
      const { data, error } = await supabase
        .from('dormitory_requests')
        .select(`
          *,
          university:universities(name_en)
        `)
        .eq('student_id', selectedStudent.id)
        .maybeSingle();

      if (!error && data) {
        setDormitoryRequest(data);
      } else {
        setDormitoryRequest(null);
      }
    } catch (error) {
      setDormitoryRequest(null);
    }
  };

  // Загрузка заявки на трансфер
  const fetchTransferRequest = async () => {
    if (!selectedStudent?.id) return;

    try {
      const { data, error } = await supabase
        .from('transfer_requests')
        .select('*')
        .eq('student_id', selectedStudent.id)
        .maybeSingle();

      if (!error && data) {
        setTransferRequest(data);
      } else {
        setTransferRequest(null);
      }
    } catch (error) {
      setTransferRequest(null);
    }
  };

  // Обновление прогресса студента при изменении документов
  useEffect(() => {
    if (selectedStudent?.id && studentDocuments) {
      const requiredTypes = requiredDocuments.filter((doc) => doc.type !== "other");
      const uploadedTypes = new Set(
        studentDocuments
          .filter((doc) => doc.document_type !== "other")
          .map((doc) => doc.document_type)
      );
      const completed = requiredTypes.filter((req) => uploadedTypes.has(req.type)).length;
      const progress = Math.round((completed / requiredTypes.length) * 100);

      // Обновляем прогресс в списке студентов
      setStudents((prev) =>
        prev.map((s) => (s.id === selectedStudent.id ? { ...s, progress } : s))
      );

      // Обновляем прогресс в selectedStudent
      setSelectedStudent((prev) => (prev ? { ...prev, progress } : null));
    }
  }, [studentDocuments, selectedStudent?.id]);

  // Закрытие меню при клике вне
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (openMenuId && menuRefs.current[openMenuId]) {
        const menuElement = menuRefs.current[openMenuId];
        if (menuElement && !menuElement.contains(event.target as Node)) {
          setOpenMenuId(null);
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openMenuId]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .eq("role", "student")
        .order("created_at", { ascending: false });

      if (profilesError) throw profilesError;

      // Загружаем все документы всех студентов
      const { data: documentsData, error: documentsError } = await supabase
        .from("documents")
        .select("user_id, document_type");

      if (documentsError) throw documentsError;

      // Загружаем визовые заявки всех студентов
      const { data: visaData, error: visaError } = await supabase
        .from("visa_requests")
        .select("student_id, id, city, preferred_date, current_step, created_at");

      if (visaError) throw visaError;

      // Создаем Map визовых заявок по student_id
      const visaMap = new Map<string, VisaRequest>();
      (visaData || []).forEach((visa) => {
        visaMap.set(visa.student_id, visa);
      });
      setStudentVisas(visaMap);

      // Загружаем заявки на общежитие всех студентов
      const { data: dormitoryData, error: dormitoryError } = await supabase
        .from("dormitory_requests")
        .select("student_id, id, status, university_id, created_at");

      if (dormitoryError) throw dormitoryError;

      // Создаем Map заявок на общежитие по student_id
      const dormitoryMap = new Map<string, DormitoryRequest>();
      (dormitoryData || []).forEach((dormitory) => {
        dormitoryMap.set(dormitory.student_id, dormitory as any);
      });
      setStudentDormitories(dormitoryMap);

      // Загружаем заявки на трансфер всех студентов
      const { data: transferData, error: transferError } = await supabase
        .from("transfer_requests")
        .select("student_id, id, status, university_city, created_at");

      if (transferError) throw transferError;

      // Создаем Map заявок на трансфер по student_id
      const transferMap = new Map<string, TransferRequest>();
      (transferData || []).forEach((transfer) => {
        transferMap.set(transfer.student_id, transfer as any);
      });
      setStudentTransfers(transferMap);

      // Загружаем все заявки всех студентов
      const { data: applicationsData, error: applicationsError } = await supabase
        .from("applications")
        .select("student_id, id, status, progress, created_at");

      if (applicationsError) throw applicationsError;

      // Группируем заявки по student_id
      const applicationsMap = new Map<string, Application[]>();
      (applicationsData || []).forEach((app) => {
        if (!applicationsMap.has(app.student_id)) {
          applicationsMap.set(app.student_id, []);
        }
        applicationsMap.get(app.student_id)!.push(app);
      });
      setAllStudentApplications(applicationsMap);

      // Группируем документы по user_id
      const documentsByUser = (documentsData || []).reduce((acc, doc) => {
        if (!acc[doc.user_id]) {
          acc[doc.user_id] = [];
        }
        acc[doc.user_id].push(doc.document_type);
        return acc;
      }, {} as Record<string, string[]>);

      // Рассчитываем прогресс для каждого студента
      const requiredTypes = requiredDocuments.filter((doc) => doc.type !== "other");
      const studentsWithProgress = (profilesData || []).map((student) => {
        const userDocTypes = documentsByUser[student.id] || [];
        const uploadedTypes = new Set(userDocTypes.filter((type) => type !== "other"));
        const completed = requiredTypes.filter((req) => uploadedTypes.has(req.type)).length;
        const progress = Math.round((completed / requiredTypes.length) * 100);

        return {
          ...student,
          progress,
        };
      });

      setStudents(studentsWithProgress);
    } catch (error: any) {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateStudent = async () => {
    setCreateLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-student", {
        body: newStudent,
      });

      if (error) throw error;

      // Record admin activity for creating student
      if (data?.user_id) {
        await recordAdminStudentActivity(data.user_id, 'create');
        await logAdminActivity({
          actionType: 'create',
          entityType: 'student',
          entityId: data.user_id,
          entityName: `${newStudent.last_name} ${newStudent.first_name}`,
          details: { email: newStudent.email },
        });
      }

      toast({
        title: "Успешно",
        description: "Студент создан, учетные данные отправлены на email",
      });

      setIsCreateDialogOpen(false);
      setNewStudent({
        email: "",
        first_name: "",
        last_name: "",
      });
      fetchStudents();
    } catch (error: any) {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setCreateLoading(false);
    }
  };

  // Определяем колонки таблицы
  const columns: Column<Student>[] = [
    {
      key: "last_name",
      label: "Фамилия",
      width: "minmax(0, 1fr)",
      sortable: true,
      sortFn: (a, b) => (a.last_name || "").localeCompare(b.last_name || ""),
      render: (student) => <span>{student.last_name || "—"}</span>,
    },
    {
      key: "first_name",
      label: "Имя",
      width: "minmax(0, 1fr)",
      sortable: true,
      sortFn: (a, b) => (a.first_name || "").localeCompare(b.first_name || ""),
      render: (student) => <span>{student.first_name || "—"}</span>,
    },
    {
      key: "middle_name",
      label: "Отчество",
      width: "minmax(0, 1fr)",
      sortable: true,
      sortFn: (a, b) => (a.middle_name || "").localeCompare(b.middle_name || ""),
      render: (student) => (
        <span className="opacity-70">{student.middle_name || "—"}</span>
      ),
    },
    {
      key: "email",
      label: "Почта",
      width: "minmax(0, 1fr)",
      sortable: true,
      sortFn: (a, b) => a.email.localeCompare(b.email),
      render: (student) => <span>{student.email}</span>,
    },
    {
      key: "phone",
      label: "Телефон",
      width: "minmax(0, 1fr)",
      sortable: true,
      sortFn: (a, b) => (a.phone || "").localeCompare(b.phone || ""),
      render: (student) => <span>{student.phone || "—"}</span>,
    },
    {
      key: "city",
      label: "Город",
      width: "minmax(0, 1fr)",
      sortable: true,
      sortFn: (a, b) => (a.city || "").localeCompare(b.city || ""),
      render: (student) => <span>{student.city || "—"}</span>,
    },
    {
      key: "progress",
      label: "Оформление",
      width: "minmax(0, 1fr)",
      sortable: true,
      sortFn: (a, b) => a.progress - b.progress,
      render: (student) => (
        <div className="flex items-center gap-2">
          <div className="w-[100px] bg-secondary rounded-full h-2">
            <div
              className="bg-accent h-2 rounded-full transition-all duration-300"
              style={{ width: `${student.progress}%` }}
            />
          </div>
          <span className="text-xs whitespace-nowrap opacity-70">
            {student.progress}%
          </span>
        </div>
      ),
    },
    {
      key: "applications",
      label: "Заявки",
      width: "minmax(0, 1fr)",
      sortable: false,
      render: (student) => {
        const applications = allStudentApplications.get(student.id) || [];
        if (applications.length === 0) return null;

        // Считаем по категориям
        const successful = applications.filter(app => app.status === 'invitation_received').length;
        const inProgress = applications.filter(app => app.status !== 'rejected' && app.status !== 'invitation_received').length;
        const rejected = applications.filter(app => app.status === 'rejected').length;

        const parts = [];
        if (successful > 0) {
          parts.push(
            <Tooltip key="success">
              <TooltipTrigger asChild>
                <span className="text-green-600 font-semibold">✓{successful}</span>
              </TooltipTrigger>
              <TooltipContent>Приглашение получено</TooltipContent>
            </Tooltip>
          );
        }
        if (inProgress > 0) {
          parts.push(
            <Tooltip key="progress">
              <TooltipTrigger asChild>
                <span className="text-muted-foreground">~{inProgress}</span>
              </TooltipTrigger>
              <TooltipContent>В работе</TooltipContent>
            </Tooltip>
          );
        }
        if (rejected > 0) {
          parts.push(
            <Tooltip key="rejected">
              <TooltipTrigger asChild>
                <span className="text-red-600">✗{rejected}</span>
              </TooltipTrigger>
              <TooltipContent>Отклонено</TooltipContent>
            </Tooltip>
          );
        }

        return (
          <div className="dt-measure inline-flex items-center justify-center px-1.5 w-full">
            <div className="text-sm text-center">
              <div className="font-medium">Всего: {applications.length}</div>
              <div className="flex items-center justify-center gap-1.5 mt-0.5">
                {parts}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      key: "visa",
      label: "Заявки",
      width: "minmax(0, 1fr)",
      sortable: true,
      sortFn: (a, b) => {
        const visaA = studentVisas.get(a.id);
        const visaB = studentVisas.get(b.id);
        if (!visaA && !visaB) return 0;
        if (!visaA) return 1;
        if (!visaB) return -1;
        return visaA.current_step - visaB.current_step;
      },
      render: (student) => {
        const visa = studentVisas.get(student.id);
        if (!visa) return null;

        const step = VISA_STEPS.find(s => s.value === visa.current_step);
        const isCompleted = visa.current_step === 6;

        return (
          <div className="dt-measure inline-flex items-center justify-center px-1.5 w-full">
            <Badge
              variant="default"
              className={`text-xs whitespace-nowrap ${isCompleted ? 'bg-green-500' : 'bg-yellow-500'}`}
            >
              {step?.label || 'Неизвестно'}
            </Badge>
          </div>
        );
      },
    },
    {
      key: "dormitory",
      label: "Общежитие",
      width: "minmax(0, 1fr)",
      sortable: true,
      sortFn: (a, b) => {
        const dormA = studentDormitories.get(a.id);
        const dormB = studentDormitories.get(b.id);
        if (!dormA && !dormB) return 0;
        if (!dormA) return 1;
        if (!dormB) return -1;
        return (dormA.status || "").localeCompare(dormB.status || "");
      },
      render: (student) => {
        const dormitory = studentDormitories.get(student.id);
        if (!dormitory) return null;

        const statusInfo = getDormitoryStatusInfo(dormitory.status);
        return (
          <div className="dt-measure inline-flex items-center justify-center px-1.5 w-full">
            <Badge variant={statusInfo.variant} className="text-xs whitespace-nowrap">
              {statusInfo.label}
            </Badge>
          </div>
        );
      },
    },
    {
      key: "transfer",
      label: "Трансфер",
      width: "1fr",
      sortable: true,
      sortFn: (a, b) => {
        const transA = studentTransfers.get(a.id);
        const transB = studentTransfers.get(b.id);
        if (!transA && !transB) return 0;
        if (!transA) return 1;
        if (!transB) return -1;
        return (transA.status || "").localeCompare(transB.status || "");
      },
      render: (student) => {
        const transfer = studentTransfers.get(student.id);
        if (!transfer) return null;

        const statusInfo = getTransferStatusInfo(transfer.status);
        return (
          <div className="dt-measure inline-flex items-center justify-center px-1.5 w-full">
            <Badge variant={statusInfo.variant} className="text-xs whitespace-nowrap">
              {statusInfo.label}
            </Badge>
          </div>
        );
      },
    },
    {
      key: "actions",
      label: "",
      width: "60px",
      render: (student) => (
        <div className="flex items-center justify-center -translate-x-8">
          <Button
            size="sm"
            variant="ghost"
            className="h-8 w-8 p-0 text-accent hover:text-accent hover:bg-accent/10"
            onClick={async (e) => {
              e.stopPropagation();
              await recordAdminStudentActivity(student.id, 'view');
              navigate(`/admin/students/${student.id}`);
            }}
            title="Открыть личный кабинет студента"
          >
            <Eye className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  // Функция поиска
  const searchFn = (student: Student, query: string) => {
    const lowerQuery = query.toLowerCase();

    return (
      student.last_name?.toLowerCase().includes(lowerQuery) ||
      student.first_name?.toLowerCase().includes(lowerQuery) ||
      student.middle_name?.toLowerCase().includes(lowerQuery) ||
      student.email.toLowerCase().includes(lowerQuery) ||
      student.phone?.toLowerCase().includes(lowerQuery) ||
      student.city?.toLowerCase().includes(lowerQuery) ||
      false
    );
  };

  const handleSave = async () => {
    if (!selectedStudent) return;

    try {
      // Сохранение профиля студента
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: selectedStudent.first_name,
          last_name: selectedStudent.last_name,
          middle_name: selectedStudent.middle_name,
          email: selectedStudent.email,
          phone: selectedStudent.phone,
          city: selectedStudent.city,
          country: selectedStudent.country,
          birth_date: selectedStudent.birth_date,
          comment: selectedStudent.comment,
          transfer_enabled: selectedStudent.transfer_enabled,
          dormitory_enabled: selectedStudent.dormitory_enabled,
        })
        .eq("id", selectedStudent.id);

      if (error) throw error;

      // Сохранение визовой заявки если она существует
      if (visaRequest) {
        const oldStep = visaRequest.current_step;
        const newStep = visaFormData.current_step;

        const { error: visaError } = await supabase
          .from('visa_requests')
          .update({
            city: visaFormData.city,
            preferred_date: visaFormData.preferred_date,
            current_step: visaFormData.current_step,
          })
          .eq('id', visaRequest.id);

        if (visaError) throw visaError;

        // Обновляем локальное состояние визы
        setVisaRequest({ ...visaRequest, ...visaFormData });

        // Send notification if visa step changed
        if (oldStep !== newStep) {
          const notification = getVisaNotification(newStep);
          const link = getEntityLink("visa");

          try {
            await supabase.functions.invoke("send-notification", {
              body: {
                user_id: selectedStudent.id,
                entity_type: "visa",
                entity_id: visaRequest.id,
                title: notification.title,
                message: notification.message,
                link: link,
              },
            });
          } catch (notificationError) {
            console.error("Failed to send visa notification:", notificationError);
            // Don't block the update if notification fails
          }
        }
      }

      // Record admin activity
      await recordAdminStudentActivity(selectedStudent.id, 'edit');
      await logAdminActivity({
        actionType: 'edit',
        entityType: 'student',
        entityId: selectedStudent.id,
        entityName: `${selectedStudent.last_name} ${selectedStudent.first_name}`,
      });

      toast({ title: "Успешно", description: "Профиль обновлен" });
      setOriginalStudent({ ...selectedStudent });
      fetchStudents();
    } catch (error: any) {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    try {
      // Get student name before deletion
      const student = students.find(s => s.id === studentId);
      const studentName = student ? `${student.last_name} ${student.first_name}` : 'Неизвестный студент';

      const { error } = await supabase
        .from("profiles")
        .delete()
        .eq("id", studentId);

      if (error) throw error;

      // Log deletion
      await logAdminActivity({
        actionType: 'delete',
        entityType: 'student',
        entityId: studentId,
        entityName: studentName,
      });

      toast({
        title: "Успешно",
        description: "Студент удален"
      });
      setIsEditDialogOpen(false);
      setSelectedStudent(null);
      setOriginalStudent(null);
      fetchStudents();
    } catch (error: any) {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  // Проверка наличия изменений
  const hasChanges = () => {
    if (!selectedStudent || !originalStudent) return false;

    const profileChanged =
      selectedStudent.first_name !== originalStudent.first_name ||
      selectedStudent.last_name !== originalStudent.last_name ||
      selectedStudent.middle_name !== originalStudent.middle_name ||
      selectedStudent.email !== originalStudent.email ||
      selectedStudent.phone !== originalStudent.phone ||
      selectedStudent.city !== originalStudent.city ||
      selectedStudent.country !== originalStudent.country ||
      selectedStudent.birth_date !== originalStudent.birth_date ||
      selectedStudent.comment !== originalStudent.comment ||
      selectedStudent.transfer_enabled !== originalStudent.transfer_enabled ||
      selectedStudent.dormitory_enabled !== originalStudent.dormitory_enabled;

    // Проверка изменений визовой заявки
    const visaChanged = visaRequest && (
      visaFormData.city !== visaRequest.city ||
      visaFormData.preferred_date !== visaRequest.preferred_date ||
      visaFormData.current_step !== visaRequest.current_step
    );

    return profileChanged || !!visaChanged;
  };

  // Обработка закрытия диалога
  const handleDialogClose = (open: boolean) => {
    if (!open && hasChanges()) {
      const confirmText = "У вас есть несохраненные изменения. Закрыть без сохранения?";
      if (!window.confirm(confirmText)) {
        return;
      }
    }

    if (!open) {
      setSelectedStudent(null);
      setOriginalStudent(null);
    }
    setIsEditDialogOpen(open);
  };

  // Подсчет прогресса на основе документов
  const calculateProgress = () => {
    if (!studentDocuments) return 0;
    const requiredTypes = requiredDocuments.filter((doc) => doc.type !== "other");
    const uploadedTypes = new Set(
      studentDocuments
        .filter((doc) => doc.document_type !== "other")
        .map((doc) => doc.document_type)
    );

    const completed = requiredTypes.filter((req) => uploadedTypes.has(req.type)).length;
    return Math.round((completed / requiredTypes.length) * 100);
  };

  return (
    
      <div className="flex flex-col gap-6">
        {/* Edit Student Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={handleDialogClose}>
          <DialogContent className="max-w-4xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>Профиль абитуриента</DialogTitle>
            </DialogHeader>
            {selectedStudent && (
              <>
              <div className="space-y-6 overflow-y-auto max-h-[calc(90vh-200px)] pr-2">
                {/* Personal Information Card */}
                <Card className="shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center space-x-2">
                      <User className="h-5 w-5 text-accent" />
                      <span>Личные данные</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Left Column - ФИО */}
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="lastName" className="text-sm font-medium">
                            Фамилия
                          </Label>
                          <Input
                            id="lastName"
                            value={selectedStudent.last_name}
                            onChange={(e) =>
                              setSelectedStudent({
                                ...selectedStudent,
                                last_name: e.target.value,
                              })
                            }
                            className="bg-muted/50"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="firstName" className="text-sm font-medium">
                            Имя
                          </Label>
                          <Input
                            id="firstName"
                            value={selectedStudent.first_name}
                            onChange={(e) =>
                              setSelectedStudent({
                                ...selectedStudent,
                                first_name: e.target.value,
                              })
                            }
                            className="bg-muted/50"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="middleName" className="text-sm font-medium">
                            Отчество
                          </Label>
                          <Input
                            id="middleName"
                            value={selectedStudent.middle_name || ""}
                            onChange={(e) =>
                              setSelectedStudent({
                                ...selectedStudent,
                                middle_name: e.target.value,
                              })
                            }
                            className="bg-muted/50"
                          />
                        </div>
                      </div>

                      {/* Right Column - Контакты */}
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="email" className="text-sm font-medium">
                            Электронная почта
                          </Label>
                          <div className="relative">
                            <MailIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                              id="email"
                              value={selectedStudent.email}
                              onChange={(e) =>
                                setSelectedStudent({
                                  ...selectedStudent,
                                  email: e.target.value,
                                })
                              }
                              className="pl-10 bg-muted/50"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="phone" className="text-sm font-medium">
                            Телефон
                          </Label>
                          <div className="relative">
                            <PhoneIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                              id="phone"
                              value={selectedStudent.phone || ""}
                              onChange={(e) =>
                                setSelectedStudent({
                                  ...selectedStudent,
                                  phone: e.target.value,
                                })
                              }
                              className="pl-10 bg-muted/50"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="city" className="text-sm font-medium">
                              Город
                            </Label>
                            <div className="relative">
                              <MapPinIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                              <Input
                                id="city"
                                value={selectedStudent.city || ""}
                                onChange={(e) =>
                                  setSelectedStudent({
                                    ...selectedStudent,
                                    city: e.target.value,
                                  })
                                }
                                className="pl-10 bg-muted/50"
                              />
                            </div>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="birthDate" className="text-sm font-medium">
                              Дата рождения
                            </Label>
                            <div className="relative">
                              <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                              <Input
                                id="birthDate"
                                type="date"
                                value={selectedStudent.birth_date || ""}
                                onChange={(e) =>
                                  setSelectedStudent({
                                    ...selectedStudent,
                                    birth_date: e.target.value,
                                  })
                                }
                                className="pl-10 bg-muted/50"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Manager Comment and Additional Services Card */}
                <Card className="shadow-sm">
                  <CardContent className="pt-6">
                    <div className="grid md:grid-cols-2 gap-6">
                      {/* Left Column - Manager Comment */}
                      <div className="space-y-2">
                        <Label htmlFor="managerComment" className="text-sm font-medium">
                          Комментарий менеджера
                        </Label>
                        <textarea
                          id="managerComment"
                          value={selectedStudent.comment || ""}
                          onChange={(e) =>
                            setSelectedStudent({
                              ...selectedStudent,
                              comment: e.target.value,
                            })
                          }
                          className="w-full min-h-[120px] px-3 py-2 text-sm rounded-md border border-input bg-muted/50 resize-none"
                        />
                      </div>

                      {/* Right Column - Additional Services */}
                      <div className="space-y-4">
                        <Label className="text-sm font-medium">Дополнительные услуги</Label>

                        <div className="space-y-3">
                          <div className="flex items-center justify-between p-3 rounded-lg border bg-card/50">
                            <div className="flex items-center space-x-2">
                              <span className="text-sm">Трансфер</span>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedStudent.transfer_enabled || false}
                                onChange={(e) =>
                                  setSelectedStudent({
                                    ...selectedStudent,
                                    transfer_enabled: e.target.checked,
                                  })
                                }
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-accent/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent"></div>
                            </label>
                          </div>

                          <div className="flex items-center justify-between p-3 rounded-lg border bg-card/50">
                            <div className="flex items-center space-x-2">
                              <span className="text-sm">Общежитие</span>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedStudent.dormitory_enabled || false}
                                onChange={(e) =>
                                  setSelectedStudent({
                                    ...selectedStudent,
                                    dormitory_enabled: e.target.checked,
                                  })
                                }
                                className="sr-only peer"
                              />
                              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-accent/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent"></div>
                            </label>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Progress Card */}
                <Card className="border-l-4 border-l-accent">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Оформление</span>
                      <span className="text-sm text-muted-foreground">
                        {calculateProgress()}%
                      </span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2">
                      <div
                        className="bg-accent h-2 rounded-full transition-all duration-300"
                        style={{ width: `${calculateProgress()}%` }}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Required Documents Card */}
                <Card className="shadow-sm">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center space-x-2">
                      <FileText className="h-5 w-5 text-accent" />
                      <span>Необходимые документы</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {documentsLoading ? (
                      <div className="text-center py-4 text-muted-foreground">
                        Загрузка документов...
                      </div>
                    ) : (
                      <>
                    <div className="grid grid-cols-2 gap-3">
                      {requiredDocuments.map((doc, index) => {
                        const docsByType = studentDocuments.filter(
                          (d) => d.document_type === doc.type
                        );
                        const hasDocuments = docsByType.length > 0;

                        return (
                          <div
                            key={index}
                            className="flex items-center justify-between p-3 rounded-lg border bg-card/50"
                          >
                            <div className="flex items-center space-x-3 flex-1 min-w-0">
                              <div className="flex-shrink-0">
                                {hasDocuments ? (
                                  <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center">
                                    <Check className="h-4 w-4 text-green-600" />
                                  </div>
                                ) : (
                                  <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-xs font-medium">
                                    {index + 1}
                                  </div>
                                )}
                              </div>
                              <span className="text-sm truncate">{doc.label}</span>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                              {/* 1. Просмотр документа */}
                              {hasDocuments && (
                                docsByType.length === 1 ? (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 w-7 p-0"
                                    onClick={() => downloadDocument(docsByType[0])}
                                    title={`Просмотр ${docsByType[0].name}`}
                                  >
                                    <Eye className="h-3 w-3" />
                                  </Button>
                                ) : (
                                  <div
                                    className="relative"
                                    ref={(el) =>
                                      (menuRefs.current[`view-${doc.type}-${index}`] = el)
                                    }
                                  >
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-7 w-7 p-0"
                                      title="Выбрать документ для просмотра"
                                      onClick={() =>
                                        setOpenMenuId(
                                          openMenuId === `view-${doc.type}-${index}`
                                            ? null
                                            : `view-${doc.type}-${index}`
                                        )
                                      }
                                    >
                                      <Eye className="h-3 w-3" />
                                    </Button>
                                    {openMenuId === `view-${doc.type}-${index}` && (
                                      <div className="absolute left-0 top-full mt-1 z-50 min-w-64 max-w-md rounded-md border bg-popover p-2 text-popover-foreground shadow-md">
                                        <div className="space-y-1">
                                          <p className="text-xs font-medium text-muted-foreground px-2 py-1">
                                            Выберите документ:
                                          </p>
                                          {docsByType.map((document) => (
                                            <button
                                              key={document.id}
                                              onClick={() => {
                                                downloadDocument(document);
                                                setOpenMenuId(null);
                                              }}
                                              className="w-full flex items-center px-2 py-1.5 text-xs rounded hover:bg-accent hover:text-accent-foreground cursor-pointer"
                                            >
                                              <Eye className="h-3 w-3 mr-2 flex-shrink-0" />
                                              <span className="truncate">{document.name}</span>
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )
                              )}

                              {/* 2. Загрузка документа */}
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 p-0"
                                onClick={() => {
                                  setPreselectedDocumentType(doc.type);
                                  setIsUploadDialogOpen(true);
                                }}
                                title={`Загрузить ${doc.label}`}
                              >
                                <Upload className="h-3 w-3" />
                              </Button>

                              {/* 3. Пробел - Badge с количеством */}
                              {hasDocuments && doc.multiple && docsByType.length > 1 && (
                                <Badge variant="secondary" className="text-xs px-1.5 py-0 mx-1">
                                  {docsByType.length}
                                </Badge>
                              )}

                              {/* 4. Удаление документа */}
                              {hasDocuments && (
                                docsByType.length === 1 ? (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                                    onClick={() => {
                                      if (
                                        confirm(
                                          `Удалить документ "${docsByType[0].name}"?`
                                        )
                                      ) {
                                        deleteDocument(docsByType[0].id);
                                      }
                                    }}
                                    title="Удалить документ"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                ) : (
                                  <div
                                    className="relative"
                                    ref={(el) =>
                                      (menuRefs.current[`delete-${doc.type}-${index}`] = el)
                                    }
                                  >
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                                      title="Выбрать документ для удаления"
                                      onClick={() =>
                                        setOpenMenuId(
                                          openMenuId === `delete-${doc.type}-${index}`
                                            ? null
                                            : `delete-${doc.type}-${index}`
                                        )
                                      }
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                    {openMenuId === `delete-${doc.type}-${index}` && (
                                      <div className="absolute left-0 top-full mt-1 z-50 min-w-64 max-w-md rounded-md border bg-popover p-2 text-popover-foreground shadow-md">
                                        <div className="space-y-1">
                                          <p className="text-xs font-medium text-muted-foreground px-2 py-1">
                                            Выберите документ для удаления:
                                          </p>
                                          {docsByType.map((document) => (
                                            <button
                                              key={document.id}
                                              onClick={() => {
                                                if (
                                                  confirm(
                                                    `Удалить документ "${document.name}"?`
                                                  )
                                                ) {
                                                  deleteDocument(document.id);
                                                  setOpenMenuId(null);
                                                }
                                              }}
                                              className="w-full flex items-center px-2 py-1.5 text-xs rounded hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                                            >
                                              <Trash2 className="h-3 w-3 mr-2 flex-shrink-0" />
                                              <span className="truncate">{document.name}</span>
                                            </button>
                                          ))}
                                          <div className="border-t my-1" />
                                          <button
                                            onClick={() => {
                                              if (
                                                confirm(
                                                  `Удалить все документы типа "${doc.label}" (${docsByType.length} шт.)?`
                                                )
                                              ) {
                                                Promise.all(
                                                  docsByType.map((document) =>
                                                    deleteDocument(document.id)
                                                  )
                                                ).then(() => {
                                                  setOpenMenuId(null);
                                                });
                                              }
                                            }}
                                            className="w-full flex items-center px-2 py-1.5 text-xs rounded hover:bg-destructive/20 text-destructive font-medium cursor-pointer"
                                          >
                                            <Trash2 className="h-3 w-3 mr-2 flex-shrink-0" />
                                            Удалить все ({docsByType.length})
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                  )}
                  </CardContent>
                </Card>

                {/* Applications Card */}
                {studentApplications.length > 0 && (
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center space-x-2">
                        <GraduationCap className="h-5 w-5 text-accent" />
                        <span>Заявки в университеты</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {studentApplications.map((app) => {
                          const statusInfo = getApplicationStatusInfo(app.status);
                          const progress = getProgressByStatus(app.status);
                          return (
                            <div
                              key={app.id}
                              className="p-3 rounded-lg border cursor-pointer hover:shadow-md transition-all duration-200 hover:border-primary/20"
                              onClick={() => {
                                setSelectedApplication(app);
                                setIsApplicationDialogOpen(true);
                              }}
                            >
                              <div className="flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <UniversityIcon className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                                  <div className="min-w-0 flex-1">
                                    <p className="font-medium text-sm truncate" title={app.university?.name_en}>
                                      {app.university?.name_en || 'Не указано'}
                                    </p>
                                    <p className="text-xs text-muted-foreground truncate" title={app.program}>
                                      {app.program}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-3 flex-shrink-0">
                                  <Badge variant={statusInfo.variant} className="text-xs whitespace-nowrap">
                                    {statusInfo.label}
                                  </Badge>
                                  <span className="text-sm text-muted-foreground whitespace-nowrap min-w-[45px] text-right">
                                    {progress}%
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Visa Request Card */}
                {visaRequest && (
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center space-x-2">
                        <Plane className="h-5 w-5 text-accent" />
                        <span>Заявка на визу</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Город подачи</Label>
                            <Input
                              value={visaFormData.city}
                              onChange={(e) => setVisaFormData({ ...visaFormData, city: e.target.value })}
                              className="bg-muted/50"
                              placeholder="Город"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Дата выезда</Label>
                            <Input
                              type="date"
                              value={visaFormData.preferred_date}
                              onChange={(e) => setVisaFormData({ ...visaFormData, preferred_date: e.target.value })}
                              className="bg-muted/50"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Статус процесса оформления</Label>
                          <Select
                            value={visaFormData.current_step.toString()}
                            onValueChange={(value) => setVisaFormData({ ...visaFormData, current_step: parseInt(value) })}
                          >
                            <SelectTrigger className="bg-muted/50">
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
                          <p className="text-xs text-muted-foreground">
                            Студент увидит актуальный статус процесса в своем личном кабинете
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Dormitory Request Card */}
                {dormitoryRequest && (
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center space-x-2">
                        <Home className="h-5 w-5 text-accent" />
                        <span>Заявка на общежитие</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div
                          className="p-3 rounded-lg border cursor-pointer hover:shadow-md transition-all duration-200 hover:border-primary/20"
                          onClick={() => {
                            setSelectedDormitory(dormitoryRequest);
                            setIsDormitoryDialogOpen(true);
                          }}
                        >
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <Home className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-sm truncate" title={dormitoryRequest.university?.name_en}>
                                  {dormitoryRequest.university?.name_en || 'Не указано'}
                                </p>
                                <p className="text-xs text-muted-foreground truncate">
                                  {dormitoryRequest.room_type || 'Тип комнаты не указан'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 flex-shrink-0">
                              <Badge variant={getDormitoryStatusInfo(dormitoryRequest.status).variant} className="text-xs whitespace-nowrap">
                                {getDormitoryStatusInfo(dormitoryRequest.status).label}
                              </Badge>
                              <span className="text-sm text-muted-foreground whitespace-nowrap min-w-[45px] text-right">
                                {getDormitoryTransferProgressByStatus(dormitoryRequest.status)}%
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Transfer Request Card */}
                {transferRequest && (
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center space-x-2">
                        <Car className="h-5 w-5 text-accent" />
                        <span>Заявка на трансфер</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div
                          className="p-3 rounded-lg border cursor-pointer hover:shadow-md transition-all duration-200 hover:border-primary/20"
                          onClick={() => {
                            setSelectedTransfer(transferRequest);
                            setIsTransferDialogOpen(true);
                          }}
                        >
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <Car className="h-5 w-5 text-muted-foreground flex-shrink-0" />
                              <div className="min-w-0 flex-1">
                                <p className="font-medium text-sm truncate">
                                  {transferRequest.from_location || 'Не указано'} → {transferRequest.to_location || 'Не указано'}
                                </p>
                                <p className="text-xs text-muted-foreground truncate">
                                  {transferRequest.university_city || 'Город не указан'} • {transferRequest.preferred_date ? new Date(transferRequest.preferred_date).toLocaleDateString('ru-RU') : 'Дата не указана'}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 flex-shrink-0">
                              <Badge variant={getTransferStatusInfo(transferRequest.status).variant} className="text-xs whitespace-nowrap">
                                {getTransferStatusInfo(transferRequest.status).label}
                              </Badge>
                              <span className="text-sm text-muted-foreground whitespace-nowrap min-w-[45px] text-right">
                                {getDormitoryTransferProgressByStatus(transferRequest.status)}%
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Кнопки действий */}
              <div className="flex gap-2 pt-4 items-center">
                <Button
                  className="flex-1 bg-primary hover:bg-primary/90 text-white"
                  onClick={handleSave}
                  disabled={!hasChanges()}
                >
                  Сохранить изменения
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => {
                    const confirmText = `Удалить студента ${selectedStudent.last_name} ${selectedStudent.first_name}?`;
                    if (window.confirm(confirmText)) {
                      handleDeleteStudent(selectedStudent.id);
                    }
                  }}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Upload Document Dialog */}
        {selectedStudent && (
          <DocumentUploadDialog
            open={isUploadDialogOpen}
            onOpenChange={setIsUploadDialogOpen}
            onUpload={uploadDocument}
            uploading={uploading}
            preselectedType={preselectedDocumentType}
          />
        )}

        {/* Application Edit Dialog */}
        <Dialog open={isApplicationDialogOpen} onOpenChange={setIsApplicationDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>Редактирование заявки</DialogTitle>
            </DialogHeader>
            {selectedApplication && (
              <>
                <div className="space-y-6 overflow-y-auto max-h-[calc(90vh-200px)] pr-2">
                  {/* Main Info Card */}
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center space-x-2">
                        <FileText className="h-5 w-5 text-accent" />
                        <span>Основная информация</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-6">
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Университет</Label>
                            <div className="relative">
                              <UniversityIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                              <Input
                                value={selectedApplication.university?.name_en || 'Не указано'}
                                readOnly
                                className="pl-10 bg-muted/50"
                              />
                            </div>
                          </div>

                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Статус</Label>
                            <Select
                              value={selectedApplication.status}
                              onValueChange={(v) => setSelectedApplication({...selectedApplication, status: v})}
                            >
                              <SelectTrigger className="bg-muted/50">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending">На рассмотрении</SelectItem>
                                <SelectItem value="documents_requested">Запрос доп. документов</SelectItem>
                                <SelectItem value="documents_accepted">Документы приняты</SelectItem>
                                <SelectItem value="preliminary_admission">Предварительное зачисление</SelectItem>
                                <SelectItem value="invitation_received">Приглашение получено</SelectItem>
                                <SelectItem value="rejected">Заявка отклонена</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Направление обучения</Label>
                          <Input
                            placeholder="Название программы"
                            value={selectedApplication.program || ''}
                            onChange={(e) => setSelectedApplication({...selectedApplication, program: e.target.value})}
                            className="bg-muted/50"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Progress Card */}
                  <Card className="border-l-4 border-l-accent">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl" role="img" aria-label="status">
                            {getApplicationStatusInfo(selectedApplication.status).emoji}
                          </span>
                          <span className="text-sm font-medium">
                            {getApplicationStatusInfo(selectedApplication.status).label}
                          </span>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {getProgressByStatus(selectedApplication.status)}%
                        </span>
                      </div>
                      <div className="w-full bg-secondary rounded-full h-2">
                        <div
                          className="bg-accent h-2 rounded-full transition-all duration-300"
                          style={{ width: `${getProgressByStatus(selectedApplication.status)}%` }}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Additional Info Card */}
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center space-x-2">
                        <Banknote className="h-5 w-5 text-accent" />
                        <span>Дополнительная информация</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Расходы на вуз</Label>
                          <Textarea
                            placeholder="Информация о расходах на обучение..."
                            value={selectedApplication.university_expenses || ''}
                            onChange={(e) => setSelectedApplication({...selectedApplication, university_expenses: e.target.value})}
                            className="bg-muted/50 min-h-[100px]"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label className="text-sm font-medium">Комментарий (виден всем)</Label>
                          <Textarea
                            placeholder="Добавить комментарий к заявке..."
                            value={selectedApplication.manager_comment || ''}
                            onChange={(e) => setSelectedApplication({...selectedApplication, manager_comment: e.target.value})}
                            className="bg-muted/50 min-h-[100px]"
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-4 items-center">
                  <Button
                    onClick={async () => {
                      try {
                        const progress = getProgressByStatus(selectedApplication.status);
                        const { error } = await supabase
                          .from('applications')
                          .update({
                            status: selectedApplication.status,
                            program: selectedApplication.program,
                            university_expenses: selectedApplication.university_expenses,
                            manager_comment: selectedApplication.manager_comment,
                            progress: progress
                          })
                          .eq('id', selectedApplication.id);

                        if (error) throw error;

                        toast({ title: "Успешно", description: "Заявка обновлена" });
                        setIsApplicationDialogOpen(false);
                        fetchApplications();
                      } catch (error: any) {
                        toast({
                          title: "Ошибка",
                          description: error.message,
                          variant: "destructive",
                        });
                      }
                    }}
                    className="flex-1 bg-primary hover:bg-primary/90 text-white"
                  >
                    Сохранить изменения
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={async () => {
                      const confirmText = `Удалить заявку в ${selectedApplication.university?.name_en}?`;
                      if (window.confirm(confirmText)) {
                        try {
                          const { error } = await supabase
                            .from('applications')
                            .delete()
                            .eq('id', selectedApplication.id);

                          if (error) throw error;

                          toast({ title: "Успешно", description: "Заявка удалена" });
                          setIsApplicationDialogOpen(false);
                          setSelectedApplication(null);
                          fetchApplications();
                        } catch (error: any) {
                          toast({
                            title: "Ошибка",
                            description: error.message,
                            variant: "destructive",
                          });
                        }
                      }
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Dormitory Edit Dialog */}
        <Dialog open={isDormitoryDialogOpen} onOpenChange={setIsDormitoryDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>Редактирование заявки на общежитие</DialogTitle>
            </DialogHeader>
            {selectedDormitory && (
              <>
                <div className="space-y-6 overflow-y-auto max-h-[calc(90vh-200px)] pr-2">
                  {/* Main Info Card */}
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center space-x-2">
                        <FileText className="h-5 w-5 text-accent" />
                        <span>Основная информация</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Университет</Label>
                            <div className="relative">
                              <Building2 className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                              <Input
                                value={selectedDormitory.university?.name_en || 'Не указано'}
                                readOnly
                                className="pl-10 bg-muted/50"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Статус</Label>
                            <Select
                              value={selectedDormitory.status}
                              onValueChange={(v) => setSelectedDormitory({...selectedDormitory, status: v})}
                            >
                              <SelectTrigger className="bg-muted/50">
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
                    </CardContent>
                  </Card>

                  {/* Progress Card */}
                  <Card className="border-l-4 border-l-accent">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl" role="img" aria-label="status">
                            {getDormitoryStatusInfo(selectedDormitory.status).emoji}
                          </span>
                          <span className="text-sm font-medium">
                            {getDormitoryStatusInfo(selectedDormitory.status).label}
                          </span>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {getDormitoryTransferProgressByStatus(selectedDormitory.status)}%
                        </span>
                      </div>
                      <div className="w-full bg-secondary rounded-full h-2">
                        <div
                          className="bg-accent h-2 rounded-full transition-all duration-300"
                          style={{ width: `${getDormitoryTransferProgressByStatus(selectedDormitory.status)}%` }}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Comment Card */}
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center space-x-2">
                        <MessageSquare className="h-5 w-5 text-accent" />
                        <span>Комментарий</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Комментарий</Label>
                        <textarea
                          placeholder="Дополнительная информация..."
                          value={selectedDormitory.comment || ''}
                          onChange={(e) => setSelectedDormitory({...selectedDormitory, comment: e.target.value})}
                          className="w-full min-h-[120px] px-3 py-2 text-sm rounded-md border border-input bg-muted/50 resize-none"
                          rows={4}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    className="flex-1 bg-primary hover:bg-primary/90 text-white"
                    onClick={async () => {
                      if (selectedDormitory) {
                        const { error } = await supabase
                          .from('dormitory_requests')
                          .update({
                            status: selectedDormitory.status,
                            comment: selectedDormitory.comment,
                          })
                          .eq('id', selectedDormitory.id);

                        if (!error) {
                          setDormitoryRequest(selectedDormitory);
                          toast({ title: "Успешно", description: "Заявка на общежитие обновлена" });
                          setIsDormitoryDialogOpen(false);
                        } else {
                          toast({ title: "Ошибка", description: error.message, variant: "destructive" });
                        }
                      }
                    }}
                  >
                    Сохранить изменения
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={async () => {
                      const confirmText = `Удалить заявку на общежитие?`;
                      if (window.confirm(confirmText)) {
                        try {
                          const { error } = await supabase
                            .from('dormitory_requests')
                            .delete()
                            .eq('id', selectedDormitory.id);

                          if (error) throw error;

                          toast({ title: "Успешно", description: "Заявка удалена" });
                          setIsDormitoryDialogOpen(false);
                          setDormitoryRequest(null);
                          fetchDormitoryRequest();
                        } catch (error: any) {
                          toast({
                            title: "Ошибка",
                            description: error.message,
                            variant: "destructive",
                          });
                        }
                      }
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Transfer Edit Dialog */}
        <Dialog open={isTransferDialogOpen} onOpenChange={setIsTransferDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh]">
            <DialogHeader>
              <DialogTitle>Редактирование заявки на трансфер</DialogTitle>
            </DialogHeader>
            {selectedTransfer && (
              <>
                <div className="space-y-6 overflow-y-auto max-h-[calc(90vh-200px)] pr-2">
                  {/* Main Info Card */}
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center space-x-2">
                        <FileText className="h-5 w-5 text-accent" />
                        <span>Основная информация</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid md:grid-cols-2 gap-6">
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Откуда</Label>
                            <Input
                              placeholder="Место отправления"
                              value={selectedTransfer.from_location || ''}
                              onChange={(e) => setSelectedTransfer({...selectedTransfer, from_location: e.target.value})}
                              className="bg-muted/50"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Дата трансфера</Label>
                            <Input
                              type="date"
                              value={selectedTransfer.preferred_date || ''}
                              onChange={(e) => setSelectedTransfer({...selectedTransfer, preferred_date: e.target.value})}
                              className="bg-muted/50"
                            />
                          </div>
                        </div>

                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Город университета</Label>
                            <div className="relative">
                              <MapPinIcon className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                              <Input
                                value={selectedTransfer.university_city || ''}
                                onChange={(e) => setSelectedTransfer({...selectedTransfer, university_city: e.target.value})}
                                placeholder="Например: Харбин"
                                className="pl-10 bg-muted/50"
                              />
                            </div>
                          </div>

                          <div className="space-y-2">
                            <Label className="text-sm font-medium">Куда</Label>
                            <Input
                              placeholder="Место назначения"
                              value={selectedTransfer.to_location || ''}
                              onChange={(e) => setSelectedTransfer({...selectedTransfer, to_location: e.target.value})}
                              className="bg-muted/50"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 mt-4">
                        <Label className="text-sm font-medium">Статус</Label>
                        <Select
                          value={selectedTransfer.status}
                          onValueChange={(v) => setSelectedTransfer({...selectedTransfer, status: v})}
                        >
                          <SelectTrigger className="bg-muted/50">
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
                    </CardContent>
                  </Card>

                  {/* Progress Card */}
                  <Card className="border-l-4 border-l-accent">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl" role="img" aria-label="status">
                            {getTransferStatusInfo(selectedTransfer.status).emoji}
                          </span>
                          <span className="text-sm font-medium">
                            {getTransferStatusInfo(selectedTransfer.status).label}
                          </span>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {getDormitoryTransferProgressByStatus(selectedTransfer.status)}%
                        </span>
                      </div>
                      <div className="w-full bg-secondary rounded-full h-2">
                        <div
                          className="bg-accent h-2 rounded-full transition-all duration-300"
                          style={{ width: `${getDormitoryTransferProgressByStatus(selectedTransfer.status)}%` }}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* Comment Card */}
                  <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center space-x-2">
                        <MessageSquare className="h-5 w-5 text-accent" />
                        <span>Комментарий</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Комментарий</Label>
                        <textarea
                          placeholder="Дополнительная информация..."
                          value={selectedTransfer.comment || ''}
                          onChange={(e) => setSelectedTransfer({...selectedTransfer, comment: e.target.value})}
                          className="w-full min-h-[120px] px-3 py-2 text-sm rounded-md border border-input bg-muted/50 resize-none"
                          rows={4}
                        />
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    className="flex-1 bg-primary hover:bg-primary/90 text-white"
                    onClick={async () => {
                      if (selectedTransfer) {
                        const { error } = await supabase
                          .from('transfer_requests')
                          .update({
                            from_location: selectedTransfer.from_location,
                            to_location: selectedTransfer.to_location,
                            university_city: selectedTransfer.university_city,
                            preferred_date: selectedTransfer.preferred_date,
                            status: selectedTransfer.status,
                            comment: selectedTransfer.comment,
                          })
                          .eq('id', selectedTransfer.id);

                        if (!error) {
                          setTransferRequest(selectedTransfer);
                          toast({ title: "Успешно", description: "Заявка на трансфер обновлена" });
                          setIsTransferDialogOpen(false);
                        } else {
                          toast({ title: "Ошибка", description: error.message, variant: "destructive" });
                        }
                      }
                    }}
                  >
                    Сохранить изменения
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={async () => {
                      const confirmText = `Удалить заявку на трансфер?`;
                      if (window.confirm(confirmText)) {
                        try {
                          const { error } = await supabase
                            .from('transfer_requests')
                            .delete()
                            .eq('id', selectedTransfer.id);

                          if (error) throw error;

                          toast({ title: "Успешно", description: "Заявка удалена" });
                          setIsTransferDialogOpen(false);
                          setTransferRequest(null);
                          fetchTransferRequest();
                        } catch (error: any) {
                          toast({
                            title: "Ошибка",
                            description: error.message,
                            variant: "destructive",
                          });
                        }
                      }
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* DataTable */}
        <DataTable
          data={students}
          columns={columns}
          onRowClick={(student) => {
            setSelectedStudent({ ...student });
            setOriginalStudent({ ...student });
            setIsEditDialogOpen(true);
          }}
          searchPlaceholder="Поиск по фамилии, имени, отчеству, почте, телефону, городу..."
          searchFn={searchFn}
          emptyMessage="Студенты не найдены"
          emptyDescription="Добавьте первого студента"
          loading={loading}
          customActions={
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90 text-white">
                  <Plus className="h-4 w-4 mr-2" />
                  Создать студента
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Новый студент</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Email *</Label>
                    <Input
                      type="email"
                      value={newStudent.email}
                      onChange={(e) =>
                        setNewStudent({ ...newStudent, email: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div>
                    <Label>Имя *</Label>
                    <Input
                      value={newStudent.first_name}
                      onChange={(e) =>
                        setNewStudent({ ...newStudent, first_name: e.target.value })
                      }
                      required
                    />
                  </div>
                  <div>
                    <Label>Фамилия *</Label>
                    <Input
                      value={newStudent.last_name}
                      onChange={(e) =>
                        setNewStudent({ ...newStudent, last_name: e.target.value })
                      }
                      required
                    />
                  </div>
                  <Button
                    onClick={handleCreateStudent}
                    className="w-full bg-primary hover:bg-primary/90 text-white"
                    disabled={
                      createLoading ||
                      !newStudent.email ||
                      !newStudent.first_name ||
                      !newStudent.last_name
                    }
                  >
                    {createLoading ? "Создание..." : "Создать и отправить email"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          }
          getRowKey={(student) => student.id}
        />
      </div>
    
  );
}
