import { useEffect, useRef,useState } from "react";
import { useNavigate } from "react-router-dom";
import { Banknote, Building2,Calendar, Car, Check, Download, Eye, FileText, Filter, GraduationCap, Home, Loader2, Mail as MailIcon, MapPin as MapPinIcon, MessageSquare, Phone as PhoneIcon, Plane, Plus, Settings as SettingsIcon, Trash2, University as UniversityIcon, Upload, User, Users } from "lucide-react";
import { Mail, Phone } from "lucide-react";

import { supabase } from "@shared/api/supabase/client";
import { useToast } from "@shared/hooks/use-toast";
import { logAdminActivity } from "@shared/lib/activityLog";
import { recordAdminStudentActivity } from "@shared/lib/adminActivity";
import { getApplicationStatusInfo, getProgressByStatus } from "@shared/lib/applicationStatus";
import { getErrorMessage } from '@shared/lib/error';
import { getEntityLink,getVisaNotification } from "@shared/lib/notificationTemplates";
import { Badge } from "@shared/ui/badge";
import { Button } from "@shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@shared/ui/card";
import { Column,DataTable } from "@shared/ui/data-table/DataTable";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@shared/ui/dialog";
import { Input } from "@shared/ui/input";
import { Label } from "@shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@shared/ui/select";
import { Textarea } from "@shared/ui/textarea";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@shared/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@shared/ui/tooltip";
import { useDocuments } from "@entities/document";
import { DocumentUploadDialog } from "@features/document-upload";
import { StudentModuleAccessManager } from "@widgets/admission";

import {
  getDormitoryStatusInfo,
  getTransferStatusInfo,
  DORMITORY_STATUS_PROGRESS,
  DormitoryStatus,
  REQUIRED_DOCUMENTS,
  VISA_STEPS
} from "@shared/const";

const getDormitoryTransferProgressByStatus = (status: string): number => {
  return DORMITORY_STATUS_PROGRESS[status as DormitoryStatus] ?? 0;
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
  responsible_admin_id?: string | null;
  progress: number;
  created_at: string;
}

interface AdminOption {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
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
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [preselectedDocumentType, setPreselectedDocumentType] = useState<string>("");
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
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
  const [adminsList, setAdminsList] = useState<AdminOption[]>([]);
  const [showMyStudents, setShowMyStudents] = useState(false);
  const [currentAdminId, setCurrentAdminId] = useState<string | null>(null);

  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const PAGE_SIZE = 50;

  const [newStudent, setNewStudent] = useState({
    email: "",
    first_name: "",
    last_name: "",
  });

  const {
    documents: studentDocuments,
    loading: documentsLoading,
    fetchDocuments,
    uploadDocument,
    downloadDocument,
    deleteDocument,
    downloadAllAsZip,
    uploading,
    uploadingType,
  } = useDocuments(selectedStudent?.id);

  useEffect(() => {
    fetchStudents();
    fetchAdmins();
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) setCurrentAdminId(data.user.id);
    });
  }, []);

  const fetchAdmins = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("id, first_name, last_name, email")
      .eq("role", "admin")
      .order("last_name");
    if (data) setAdminsList(data);
  };

  useEffect(() => {
    if (selectedStudent?.id) {
      fetchDocuments();
      fetchVisaRequest();
      fetchApplications();
      fetchDormitoryRequest();
      fetchTransferRequest();
    }
  }, [selectedStudent?.id]);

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

  useEffect(() => {
    if (selectedStudent?.id && studentDocuments) {
      const requiredTypes = REQUIRED_DOCUMENTS.filter((doc) => doc.type !== "other");
      const uploadedTypes = new Set(
        studentDocuments
          .filter((doc) => doc.document_type !== "other")
          .map((doc) => doc.document_type)
      );
      const completed = requiredTypes.filter((req) => uploadedTypes.has(req.type)).length;
      const progress = Math.round((completed / requiredTypes.length) * 100);

      setStudents((prev) =>
        prev.map((s) => (s.id === selectedStudent.id ? { ...s, progress } : s))
      );

      setSelectedStudent((prev) => (prev ? { ...prev, progress } : null));
    }
  }, [studentDocuments, selectedStudent?.id]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const { data: profilesData, error: profilesError } = await supabase
        .from("profiles")
        .select("*")
        .eq("role", "student")
        .order("created_at", { ascending: false });

      if (profilesError) throw profilesError;

      const { data: documentsData, error: documentsError } = await supabase
        .from("documents")
        .select("user_id, document_type");

      if (documentsError) throw documentsError;

      const { data: visaData, error: visaError } = await supabase
        .from("visa_requests")
        .select("student_id, id, city, preferred_date, current_step, created_at");

      if (visaError) throw visaError;

      const visaMap = new Map<string, VisaRequest>();
      (visaData || []).forEach((visa) => {
        visaMap.set(visa.student_id, visa);
      });
      setStudentVisas(visaMap);

      const { data: dormitoryData, error: dormitoryError } = await supabase
        .from("dormitory_requests")
        .select("student_id, id, status, university_id, created_at");

      if (dormitoryError) throw dormitoryError;

      const dormitoryMap = new Map<string, DormitoryRequest>();
      (dormitoryData || []).forEach((dormitory) => {
        dormitoryMap.set(dormitory.student_id, dormitory as any);
      });
      setStudentDormitories(dormitoryMap);

      const { data: transferData, error: transferError } = await supabase
        .from("transfer_requests")
        .select("student_id, id, status, university_city, created_at");

      if (transferError) throw transferError;

      const transferMap = new Map<string, TransferRequest>();
      (transferData || []).forEach((transfer) => {
        transferMap.set(transfer.student_id, transfer as any);
      });
      setStudentTransfers(transferMap);

      const { data: applicationsData, error: applicationsError } = await supabase
        .from("applications")
        .select("student_id, id, status, progress, created_at");

      if (applicationsError) throw applicationsError;

      const applicationsMap = new Map<string, Application[]>();
      (applicationsData || []).forEach((app) => {
        if (!applicationsMap.has(app.student_id)) {
          applicationsMap.set(app.student_id, []);
        }
        applicationsMap.get(app.student_id)!.push(app);
      });
      setAllStudentApplications(applicationsMap);

      const documentsByUser = (documentsData || []).reduce((acc, doc) => {
        if (!acc[doc.user_id]) {
          acc[doc.user_id] = [];
        }
        acc[doc.user_id].push(doc.document_type);
        return acc;
      }, {} as Record<string, string[]>);

      const requiredTypes = REQUIRED_DOCUMENTS.filter((doc) => doc.type !== "other");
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
      setTotalCount(studentsWithProgress.length);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error)});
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
        variant: "success",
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
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error)});
    } finally {
      setCreateLoading(false);
    }
  };

  const columns: Column<Student>[] = [
    {
      key: "actions",
      label: "",
      width: "5%",
      render: (student) => (
        <Button
          size="sm"
          variant="ghost"
          className="h-7 w-7 p-0 text-accent hover:text-accent hover:bg-accent/10"
          onClick={async (e) => {
            e.stopPropagation();
            await recordAdminStudentActivity(student.id, 'view');
            navigate(`/admin/students/${student.id}`);
          }}
          title="Открыть личный кабинет студента"
        >
          <Eye className="h-4 w-4" />
        </Button>
      ),
    },
    {
      key: "student",
      label: "Студент",
      width: "30%",
      sortable: true,
      sortFn: (a, b) => (a.last_name || "").localeCompare(b.last_name || ""),
      render: (student) => {
        const fullName = [student.last_name, student.first_name, student.middle_name]
          .filter(Boolean)
          .join(' ');
        return (
          <div className="text-left min-w-0">
            <p className="text-sm font-medium truncate" title={fullName}>{fullName || '—'}</p>
            {student.city && (
              <p className="text-xs text-muted-foreground truncate">{student.city}</p>
            )}
          </div>
        );
      },
    },
    {
      key: "progress",
      label: "Оформление",
      width: "15%",
      sortable: true,
      sortFn: (a, b) => a.progress - b.progress,
      render: (student) => (
        <div className="flex items-center justify-center gap-2">
          <div className="w-20 bg-gray-200 rounded-full h-1.5">
            <div
              className="bg-primary h-1.5 rounded-full transition-all duration-300"
              style={{ width: `${student.progress}%` }}
            />
          </div>
          <span className="text-xs text-gray-500 w-8">
            {student.progress}%
          </span>
        </div>
      ),
    },
    {
      key: "applications",
      label: "Заявки",
      width: "8%",
      sortable: false,
      render: (student) => {
        const applications = allStudentApplications.get(student.id) || [];
        if (applications.length === 0) return null;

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
          <div className="text-xs text-center">
            <div className="font-medium text-gray-700">{applications.length}</div>
            <div className="flex items-center justify-center gap-1 mt-0.5">
              {parts}
            </div>
          </div>
        );
      },
    },
    {
      key: "visa",
      label: "Виза",
      width: "14%",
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
        if (!visa) return <span className="text-gray-300">—</span>;

        const step = VISA_STEPS.find(s => s.value === visa.current_step);
        const isCompleted = visa.current_step === 6;

        return (
          <Badge
            variant="default"
            className={`text-[10px] leading-tight px-1.5 py-0.5 ${isCompleted ? 'bg-green-500' : 'bg-yellow-500'}`}
          >
            {step?.label || 'Неизвестно'}
          </Badge>
        );
      },
    },
    {
      key: "dormitory",
      label: "Общежитие",
      width: "14%",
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
        if (!dormitory) return <span className="text-gray-300">—</span>;

        const statusInfo = getDormitoryStatusInfo(dormitory.status);
        return (
          <Badge variant={statusInfo.variant} className="text-[10px] leading-tight px-1.5 py-0.5">
            {statusInfo.label}
          </Badge>
        );
      },
    },
    {
      key: "transfer",
      label: "Трансфер",
      width: "14%",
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
        if (!transfer) return <span className="text-gray-300">—</span>;

        const statusInfo = getTransferStatusInfo(transfer.status);
        return (
          <Badge variant={statusInfo.variant} className="text-[10px] leading-tight px-1.5 py-0.5">
            {statusInfo.label}
          </Badge>
        );
      },
    },
  ];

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
    if (!selectedStudent || !originalStudent) return;

    try {
      const emailChanged = selectedStudent.email !== originalStudent.email;

      if (emailChanged) {
        const { data, error: emailError } = await supabase.functions.invoke(
          "update-student-email",
          {
            body: {
              studentId: selectedStudent.id,
              newEmail: selectedStudent.email,
            },
          }
        );

        if (emailError) throw emailError;
        if (data?.error) throw new Error(data.error);

        toast({
          variant: "success",
          title: "Email изменён",
          description: `Уведомления отправлены на ${originalStudent.email} и ${selectedStudent.email}`,
        });
      }

      const updateData: Record<string, unknown> = {
        first_name: selectedStudent.first_name,
        last_name: selectedStudent.last_name,
        middle_name: selectedStudent.middle_name,
        phone: selectedStudent.phone,
        city: selectedStudent.city,
        country: selectedStudent.country,
        birth_date: selectedStudent.birth_date,
        comment: selectedStudent.comment,
        transfer_enabled: selectedStudent.transfer_enabled,
        dormitory_enabled: selectedStudent.dormitory_enabled,
        responsible_admin_id: selectedStudent.responsible_admin_id || null,
      };

      if (!emailChanged) {
        updateData.email = selectedStudent.email;
      }

      const { error } = await supabase
        .from("profiles")
        .update(updateData)
        .eq("id", selectedStudent.id);

      if (error) throw error;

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

        setVisaRequest({ ...visaRequest, ...visaFormData });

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
          }
        }
      }

      await recordAdminStudentActivity(selectedStudent.id, 'edit');
      await logAdminActivity({
        actionType: 'edit',
        entityType: 'student',
        entityId: selectedStudent.id,
        entityName: `${selectedStudent.last_name} ${selectedStudent.first_name}`,
      });

      toast({
        variant: "success",
        title: "Успешно", description: "Профиль обновлен" });
      setOriginalStudent({ ...selectedStudent });
      fetchStudents();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error)});
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    try {
      const student = students.find(s => s.id === studentId);
      const studentName = student ? `${student.last_name} ${student.first_name}` : 'Неизвестный студент';

      const { data, error } = await supabase.functions.invoke("delete-student", {
        body: { studentId },
      });

      if (error) {
        console.error("Delete student error:", error);
        throw new Error(getErrorMessage(error) || "Не удалось удалить студента");
      }

      if (data?.error) {
        throw new Error(data.error);
      }

      await logAdminActivity({
        actionType: 'delete',
        entityType: 'student',
        entityId: studentId,
        entityName: studentName,
        details: student ? { email: student.email } : undefined,
      });

      toast({
        variant: "success",
        title: "Успешно",
        description: "Студент удален"
      });
      setIsEditDialogOpen(false);
      setSelectedStudent(null);
      setOriginalStudent(null);
      fetchStudents();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error) || "Не удалось удалить студента"});
    }
  };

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
      selectedStudent.dormitory_enabled !== originalStudent.dormitory_enabled ||
      selectedStudent.responsible_admin_id !== originalStudent.responsible_admin_id;

    const visaChanged = visaRequest && (
      visaFormData.city !== visaRequest.city ||
      visaFormData.preferred_date !== visaRequest.preferred_date ||
      visaFormData.current_step !== visaRequest.current_step
    );

    return profileChanged || !!visaChanged;
  };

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

  const calculateProgress = () => {
    if (!studentDocuments) return 0;
    const requiredTypes = REQUIRED_DOCUMENTS.filter((doc) => doc.type !== "other");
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

                {/* Responsible Admin Card */}
                <Card className="shadow-sm">
                  <CardContent className="pt-6">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium flex items-center gap-2">
                        <Users className="h-4 w-4 text-accent" />
                        Ответственный администратор
                      </Label>
                      <Select
                        value={selectedStudent.responsible_admin_id || "none"}
                        onValueChange={(value) =>
                          setSelectedStudent({
                            ...selectedStudent,
                            responsible_admin_id: value === "none" ? null : value,
                          })
                        }
                      >
                        <SelectTrigger className="bg-muted/50">
                          <SelectValue placeholder="Не назначен" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Не назначен</SelectItem>
                          {adminsList.map((admin) => (
                            <SelectItem key={admin.id} value={admin.id}>
                              {admin.last_name} {admin.first_name} ({admin.email})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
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
                    <CardTitle className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <FileText className="h-5 w-5 text-accent" />
                        <span>Необходимые документы</span>
                      </div>
                      {studentDocuments.length > 0 && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            const archiveName = `${selectedStudent.last_name}_${selectedStudent.first_name}_документы`;
                            downloadAllAsZip(studentDocuments, archiveName);
                          }}
                          className="gap-2"
                        >
                          <Download className="h-4 w-4" />
                          Скачать все ({studentDocuments.length})
                        </Button>
                      )}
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
                      {REQUIRED_DOCUMENTS.map((doc, index) => {
                        const knownTypes = REQUIRED_DOCUMENTS.map(d => d.type);
                        const docsByType = doc.type === 'other'
                          ? studentDocuments.filter(d => !knownTypes.includes(d.document_type as typeof knownTypes[number]) || d.document_type === 'other')
                          : studentDocuments.filter(d => d.document_type === doc.type);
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
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-7 w-7 p-0"
                                        title="Выбрать документ для просмотра"
                                      >
                                        <Eye className="h-3 w-3" />
                                      </Button>
                                    </PopoverTrigger>
                                    <PopoverContent
                                      align="start"
                                      side="top"
                                      className="w-auto min-w-48 max-w-sm p-2"
                                    >
                                      <div className="space-y-1">
                                        <p className="text-xs font-medium text-muted-foreground px-2 py-1">
                                          Выберите документ:
                                        </p>
                                        {docsByType.map((document) => (
                                          <button
                                            key={document.id}
                                            onClick={() => downloadDocument(document)}
                                            className="w-full flex items-center px-2 py-1.5 text-xs rounded hover:bg-accent hover:text-accent-foreground cursor-pointer"
                                          >
                                            <Eye className="h-3 w-3 mr-2 flex-shrink-0" />
                                            <span className="truncate">{document.name}</span>
                                          </button>
                                        ))}
                                      </div>
                                    </PopoverContent>
                                  </Popover>
                                )
                              )}

                              {doc.type === 'other' ? (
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
                              ) : (
                                <>
                                  <input
                                    type="file"
                                    className="hidden"
                                    ref={(el) => { fileInputRefs.current[doc.type] = el; }}
                                    onChange={async (e) => {
                                      const file = e.target.files?.[0];
                                      if (file) {
                                        await uploadDocument(file, doc.type, file.name);
                                      }
                                      e.target.value = '';
                                    }}
                                  />
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="h-7 w-7 p-0"
                                    disabled={uploadingType === doc.type}
                                    onClick={() => fileInputRefs.current[doc.type]?.click()}
                                    title={`Загрузить ${doc.label}`}
                                  >
                                    {uploadingType === doc.type ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
                                  </Button>
                                </>
                              )}

                              {hasDocuments && doc.multiple && docsByType.length > 1 && (
                                <Badge variant="secondary" className="text-xs px-1.5 py-0 mx-1">
                                  {docsByType.length}
                                </Badge>
                              )}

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
                                        deleteDocument(docsByType[0]);
                                      }
                                    }}
                                    title="Удалить документ"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                ) : (
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                                        title="Выбрать документ для удаления"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </Button>
                                    </PopoverTrigger>
                                    <PopoverContent
                                      align="start"
                                      side="top"
                                      className="w-auto min-w-48 max-w-sm p-2"
                                    >
                                      <div className="space-y-1">
                                        <p className="text-xs font-medium text-muted-foreground px-2 py-1">
                                          Выберите документ для удаления:
                                        </p>
                                        {docsByType.map((document) => (
                                          <button
                                            key={document.id}
                                            onClick={() => {
                                              if (confirm(`Удалить документ "${document.name}"?`)) {
                                                deleteDocument(document);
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
                                                  deleteDocument(document)
                                                )
                                              );
                                            }
                                          }}
                                          className="w-full flex items-center px-2 py-1.5 text-xs rounded hover:bg-destructive/20 text-destructive font-medium cursor-pointer"
                                        >
                                          <Trash2 className="h-3 w-3 mr-2 flex-shrink-0" />
                                          Удалить все ({docsByType.length})
                                        </button>
                                      </div>
                                    </PopoverContent>
                                  </Popover>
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

                {/* Module Access Card */}
                <StudentModuleAccessManager studentId={selectedStudent.id} />
              </div>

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

                        toast({
        variant: "success",
        title: "Успешно", description: "Заявка обновлена" });
                        setIsApplicationDialogOpen(false);
                        fetchApplications();
                      } catch (error) {
                        toast({
                          variant: "destructive",
                          title: "Ошибка",
                          description: getErrorMessage(error)});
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

                          toast({
        variant: "success",
        title: "Успешно", description: "Заявка удалена" });
                          setIsApplicationDialogOpen(false);
                          setSelectedApplication(null);
                          fetchApplications();
                        } catch (error) {
                          toast({
                            variant: "destructive",
                            title: "Ошибка",
                            description: getErrorMessage(error)});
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
                          toast({
        variant: "success",
        title: "Успешно", description: "Заявка на общежитие обновлена" });
                          setIsDormitoryDialogOpen(false);
                        } else {
                          toast({ title: "Ошибка", description: getErrorMessage(error), variant: "destructive" });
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

                          toast({
        variant: "success",
        title: "Успешно", description: "Заявка удалена" });
                          setIsDormitoryDialogOpen(false);
                          setDormitoryRequest(null);
                          fetchDormitoryRequest();
                        } catch (error) {
                          toast({
                            variant: "destructive",
                            title: "Ошибка",
                            description: getErrorMessage(error)});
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
                          toast({
        variant: "success",
        title: "Успешно", description: "Заявка на трансфер обновлена" });
                          setIsTransferDialogOpen(false);
                        } else {
                          toast({ title: "Ошибка", description: getErrorMessage(error), variant: "destructive" });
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

                          toast({
        variant: "success",
        title: "Успешно", description: "Заявка удалена" });
                          setIsTransferDialogOpen(false);
                          setTransferRequest(null);
                          fetchTransferRequest();
                        } catch (error) {
                          toast({
                            variant: "destructive",
                            title: "Ошибка",
                            description: getErrorMessage(error)});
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
          data={showMyStudents ? students.filter(s => s.responsible_admin_id === currentAdminId) : students}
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
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-sm px-3 py-1.5 whitespace-nowrap">
                <Users className="h-3.5 w-3.5 mr-1.5" />
                {showMyStudents
                  ? `Мои: ${students.filter(s => s.responsible_admin_id === currentAdminId).length}`
                  : `Всего: ${totalCount}`
                }
              </Badge>
              <Button
                variant={showMyStudents ? "default" : "outline"}
                size="sm"
                onClick={() => setShowMyStudents(!showMyStudents)}
                className="whitespace-nowrap"
              >
                <Filter className="h-4 w-4 mr-1.5" />
                Мои студенты
              </Button>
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
            </div>
          }
          getRowKey={(student) => student.id}
        />
      </div>
    
  );
}
