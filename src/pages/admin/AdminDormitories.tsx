import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Search,
  University,
  Plus,
  User,
  ChevronUp,
  ChevronDown,
  FileText,
  MessageSquare,
  Trash2,
  Building2,
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { EDIT_DIALOG_STYLES } from "@/styles/editDialogStyles";
import { logAdminActivity } from "@/lib/activityLog";
import { getDormitoryNotification, getEntityLink } from "@/utils/notificationTemplates";

// Helper function to format full name
const formatFullName = (student: any) => {
  if (!student) return 'Не указано';
  const parts = [student.last_name, student.first_name, student.middle_name].filter(Boolean);
  return parts.join(' ');
};

// Status info for dormitory requests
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

// Progress calculation based on status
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

export default function AdminDormitories() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [universityFilter, setUniversityFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"student" | "university" | "status" | "progress">("student");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [requests, setRequests] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [universities, setUniversities] = useState<any[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [originalDormitoryStatus, setOriginalDormitoryStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newRequest, setNewRequest] = useState({
    student_id: "",
    university_id: "",
    room_type: "",
    comment: ""
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);

    const [requestsRes, studentsRes, universitiesRes] = await Promise.all([
      supabase.from('dormitory_requests').select(`
        *,
        university:universities(name_en),
        profile:profiles!dormitory_requests_student_id_fkey(first_name, last_name, middle_name)
      `).order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, first_name, last_name, middle_name').eq('role', 'student'),
      supabase.from('universities').select('id, university_id, name_en')
    ]);

    if (requestsRes.error) {
      toast({ title: "Ошибка", description: requestsRes.error.message, variant: "destructive" });
    } else {
      setRequests(requestsRes.data || []);
    }

    if (!studentsRes.error) setStudents(studentsRes.data || []);
    if (!universitiesRes.error) {
      const sorted = (universitiesRes.data || []).sort((a, b) => {
        const idA = parseInt(a.university_id || '0');
        const idB = parseInt(b.university_id || '0');
        return idA - idB;
      });
      setUniversities(sorted);
    }

    setLoading(false);
  };

  const handleCreateRequest = async () => {
    if (!newRequest.student_id || !newRequest.university_id) {
      toast({ title: "Ошибка", description: "Заполните обязательные поля", variant: "destructive" });
      return;
    }

    const { data, error } = await supabase.from('dormitory_requests').insert({
      ...newRequest,
      status: 'pending'
    }).select(`
      *,
      profile:profiles!dormitory_requests_student_id_fkey(first_name, last_name),
      university:universities(name_en)
    `).single();

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      const studentName = data.profile ? `${data.profile.last_name} ${data.profile.first_name}` : 'Неизвестный студент';
      const universityName = data.university?.name_en || 'Неизвестный университет';

      await logAdminActivity({
        actionType: 'create',
        entityType: 'dormitory_request',
        entityId: data.id,
        entityName: `${studentName} → ${universityName}`,
        details: { room_type: newRequest.room_type },
      });

      // Send notification about new dormitory request
      const notification = getDormitoryNotification('pending');
      const link = getEntityLink("dormitory");

      try {
        await supabase.functions.invoke("send-notification", {
          body: {
            user_id: newRequest.student_id,
            entity_type: "dormitory",
            entity_id: data.id,
            title: notification.title,
            message: notification.message,
            link: link,
          },
        });
      } catch (notificationError) {
        console.error("Failed to send notification:", notificationError);
        // Don't block the creation if notification fails
      }

      toast({ title: "Успешно", description: "Заявка создана" });
      setShowCreateDialog(false);
      setNewRequest({ student_id: "", university_id: "", room_type: "", comment: "" });
      fetchData();
    }
  };

  const handleUpdateRequest = async () => {
    if (!selectedRequest) return;

    const { error } = await supabase
      .from('dormitory_requests')
      .update({
        status: selectedRequest.status,
        room_type: selectedRequest.room_type,
        comment: selectedRequest.comment,
        enabled_for_student: selectedRequest.enabled_for_student
      })
      .eq('id', selectedRequest.id);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      const studentName = formatFullName(selectedRequest.profile);
      const universityName = selectedRequest.university?.name_en || 'Неизвестный университет';

      await logAdminActivity({
        actionType: 'edit',
        entityType: 'dormitory_request',
        entityId: selectedRequest.id,
        entityName: `${studentName} → ${universityName}`,
        details: {
          status: selectedRequest.status,
          room_type: selectedRequest.room_type,
        },
      });

      // Send notification if status changed
      if (originalDormitoryStatus && originalDormitoryStatus !== selectedRequest.status) {
        const notification = getDormitoryNotification(selectedRequest.status);
        const link = getEntityLink("dormitory");

        try {
          await supabase.functions.invoke("send-notification", {
            body: {
              user_id: selectedRequest.student_id,
              entity_type: "dormitory",
              entity_id: selectedRequest.id,
              title: notification.title,
              message: notification.message,
              link: link,
            },
          });
        } catch (notificationError) {
          console.error("Failed to send dormitory notification:", notificationError);
          // Don't block the update if notification fails
        }
      }

      toast({ title: "Успешно", description: "Заявка обновлена" });
      fetchData();
    }
  };

  const handleDeleteRequest = async (requestId: string) => {
    const req = requests.find(r => r.id === requestId);
    const studentName = req ? formatFullName(req.profile) : 'Неизвестный студент';
    const universityName = req?.university?.name_en || 'Неизвестный университет';

    const { error } = await supabase
      .from('dormitory_requests')
      .delete()
      .eq('id', requestId);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      await logAdminActivity({
        actionType: 'delete',
        entityType: 'dormitory_request',
        entityId: requestId,
        entityName: `${studentName} → ${universityName}`,
        details: req ? { status: req.status, room_type: req.room_type } : undefined,
      });

      toast({ title: "Успешно", description: "Заявка удалена" });
      setSelectedRequest(null);
      fetchData();
    }
  };

  const handleSortClick = (field: "student" | "university" | "status" | "progress") => {
    if (sortBy === field) {
      if (sortOrder === "asc") {
        setSortOrder("desc");
      } else if (sortOrder === "desc") {
        if (field !== "student") {
          setSortBy("student");
          setSortOrder("asc");
        } else {
          setSortOrder("asc");
        }
      }
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const filteredRequests = requests
    .filter(req => {
      const studentFullName = formatFullName(req.profile);
      const matchesSearch =
        studentFullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.university?.name_en?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.room_type?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "all" || req.status === statusFilter;
      const matchesUniversity = universityFilter === "all" || req.university_id === universityFilter;
      return matchesSearch && matchesStatus && matchesUniversity;
    })
    .sort((a, b) => {
      let compareResult = 0;
      if (sortBy === "student") {
        const nameA = formatFullName(a.profile);
        const nameB = formatFullName(b.profile);
        compareResult = nameA.localeCompare(nameB);
      } else if (sortBy === "university") {
        compareResult = (a.university?.name_en || "").localeCompare(b.university?.name_en || "");
      } else if (sortBy === "status") {
        compareResult = a.status.localeCompare(b.status);
      } else if (sortBy === "progress") {
        const progressA = getProgressByStatus(a.status);
        const progressB = getProgressByStatus(b.status);
        compareResult = progressA - progressB;
      }
      return sortOrder === "asc" ? compareResult : -compareResult;
    });

  return (
    <AdminLayout currentPage="dormitories">
      <div className="flex flex-col gap-6">
        {/* Header section with filters */}
        <div className="space-y-6">
          <div className="flex gap-4">
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90 text-white">
                  <Plus className="h-4 w-4 mr-2" />
                  Создать заявку
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Новая заявка на общежитие</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Студент</Label>
                    <Select value={newRequest.student_id} onValueChange={(v) => setNewRequest({...newRequest, student_id: v})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Выберите студента" />
                      </SelectTrigger>
                      <SelectContent>
                        {students.map(s => (
                          <SelectItem key={s.id} value={s.id}>{formatFullName(s)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Университет</Label>
                    <Select value={newRequest.university_id} onValueChange={(v) => setNewRequest({...newRequest, university_id: v})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Выберите университет" />
                      </SelectTrigger>
                      <SelectContent>
                        {universities.map(u => (
                          <SelectItem key={u.id} value={u.id}>{u.university_id} - {u.name_en}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Тип комнаты</Label>
                    <Input
                      placeholder="Например: 2-местная, 4-местная"
                      value={newRequest.room_type}
                      onChange={(e) => setNewRequest({...newRequest, room_type: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Комментарий</Label>
                    <Textarea
                      placeholder="Дополнительная информация..."
                      value={newRequest.comment}
                      onChange={(e) => setNewRequest({...newRequest, comment: e.target.value})}
                      rows={3}
                    />
                  </div>
                  <Button className="w-full bg-primary hover:bg-primary/90 text-white" onClick={handleCreateRequest}>Создать</Button>
                </div>
              </DialogContent>
            </Dialog>

            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Поиск по студенту, университету или типу комнаты..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[220px] bg-white">
                <SelectValue placeholder="Статус" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все статусы</SelectItem>
                <SelectItem value="pending">На рассмотрении</SelectItem>
                <SelectItem value="processing">В обработке</SelectItem>
                <SelectItem value="approved">Одобрено</SelectItem>
                <SelectItem value="completed">Заселен</SelectItem>
                <SelectItem value="rejected">Отклонено</SelectItem>
              </SelectContent>
            </Select>

            <Select value={universityFilter} onValueChange={setUniversityFilter}>
              <SelectTrigger className="w-[200px] bg-white">
                <SelectValue placeholder="Университет" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все университеты</SelectItem>
                {universities.map((uni) => (
                  <SelectItem key={uni.id} value={uni.id}>
                    {uni.name_en}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* List section */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-muted-foreground">Загрузка заявок...</div>
          </div>
        ) : (
          <div className="border rounded-lg overflow-hidden flex flex-col" style={{height: "calc(100vh - 240px)", gap: 0}}>
            {/* Header */}
            {filteredRequests.length > 0 && (
              <div className="grid gap-4 px-4 py-2 text-xs font-bold text-foreground uppercase tracking-wider border-b bg-background" style={{gridTemplateColumns: "1.5fr 2fr 1fr 0.8fr", flexShrink: 0}}>
                <button
                  onClick={() => handleSortClick("student")}
                  className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer text-left"
                >
                  Студент
                  <div className="w-3 h-3">
                    {sortBy === "student" ? (
                      sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3 opacity-30" />
                    )}
                  </div>
                </button>
                <button
                  onClick={() => handleSortClick("university")}
                  className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer text-left"
                >
                  Университет / Тип комнаты
                  <div className="w-3 h-3">
                    {sortBy === "university" ? (
                      sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3 opacity-30" />
                    )}
                  </div>
                </button>
                <button
                  onClick={() => handleSortClick("status")}
                  className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer text-left"
                >
                  Статус
                  <div className="w-3 h-3">
                    {sortBy === "status" ? (
                      sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3 opacity-30" />
                    )}
                  </div>
                </button>
                <button
                  onClick={() => handleSortClick("progress")}
                  className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer text-left"
                >
                  Прогресс
                  <div className="w-3 h-3">
                    {sortBy === "progress" ? (
                      sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3 opacity-30" />
                    )}
                  </div>
                </button>
              </div>
            )}

            {/* List Container */}
            <div className="flex-1 overflow-y-auto">
              {filteredRequests.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center py-12">
                    <div className="text-lg font-medium mb-2">Заявки не найдены</div>
                    <p className="text-sm text-muted-foreground">Попробуйте изменить фильтры или создайте новую заявку</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 p-2">
                  {filteredRequests.map((req) => {
                    const statusInfo = getDormitoryStatusInfo(req.status);
                    return (
                      <Dialog key={req.id}>
                        <DialogTrigger asChild>
                          <Card
                            className="p-0 hover:shadow-md transition-all duration-200 hover:border-primary/20 cursor-pointer"
                            onClick={() => {
                              setSelectedRequest(req);
                              setOriginalDormitoryStatus(req.status);
                            }}
                          >
                            <div
                              className="grid gap-4 p-4 items-center"
                              style={{gridTemplateColumns: "1.5fr 2fr 1fr 0.8fr"}}
                            >
                              {/* Студент */}
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                                  <User className="h-5 w-5 text-primary" />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium text-sm leading-tight truncate" title={formatFullName(req.profile)}>
                                    {formatFullName(req.profile)}
                                  </p>
                                  <p className="text-xs text-muted-foreground">ID: {req.id.substring(0, 8)}</p>
                                </div>
                              </div>

                              {/* Университет / Тип комнаты */}
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <Building2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                  <p className="font-medium text-sm truncate" title={req.university?.name_en}>
                                    {req.university?.name_en || 'Не указано'}
                                  </p>
                                </div>
                                <p className="text-sm text-muted-foreground truncate" title={req.room_type}>
                                  {req.room_type || 'Тип комнаты не указан'}
                                </p>
                              </div>

                              {/* Статус */}
                              <div>
                                <Badge variant={statusInfo.variant}>
                                  {statusInfo.label}
                                </Badge>
                              </div>

                              {/* Прогресс */}
                              <div className="flex items-center space-x-2">
                                <div className="w-full bg-secondary rounded-full h-2 max-w-[80px]">
                                  <div
                                    className="bg-accent h-2 rounded-full transition-all duration-300"
                                    style={{ width: `${getProgressByStatus(req.status)}%` }}
                                  />
                                </div>
                                <span className="text-sm text-muted-foreground whitespace-nowrap">{getProgressByStatus(req.status)}%</span>
                              </div>
                            </div>
                          </Card>
                        </DialogTrigger>
                        <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
                          <DialogHeader>
                            <DialogTitle>
                              Редактирование заявки на общежитие
                            </DialogTitle>
                          </DialogHeader>
                          {selectedRequest && (
                            <>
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
                                              value={formatFullName(selectedRequest.profile)}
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
                                            value={selectedRequest.room_type || ''}
                                            onChange={(e) => setSelectedRequest({...selectedRequest, room_type: e.target.value})}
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
                                              value={selectedRequest.university?.name_en || 'Не указано'}
                                              readOnly
                                              className={EDIT_DIALOG_STYLES.inputWithIcon}
                                            />
                                          </div>
                                        </div>

                                        {/* Статус */}
                                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                                          <Label className={EDIT_DIALOG_STYLES.label}>Статус</Label>
                                          <Select
                                            value={selectedRequest.status}
                                            onValueChange={(v) => setSelectedRequest({...selectedRequest, status: v})}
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
                                          checked={selectedRequest.enabled_for_student || false}
                                          onChange={(e) => setSelectedRequest({...selectedRequest, enabled_for_student: e.target.checked})}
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
                                          {getDormitoryStatusInfo(selectedRequest.status).emoji}
                                        </span>
                                        <div>
                                          <span className={EDIT_DIALOG_STYLES.progressLabel}>
                                            {getDormitoryStatusInfo(selectedRequest.status).label}
                                          </span>
                                          <p className="text-xs text-muted-foreground mt-0.5">
                                            Прогресс оформления заявки
                                          </p>
                                        </div>
                                      </div>
                                      <span className={EDIT_DIALOG_STYLES.progressValue}>
                                        {getProgressByStatus(selectedRequest.status)}%
                                      </span>
                                    </div>
                                    <div className={EDIT_DIALOG_STYLES.progressBg}>
                                      <div
                                        className={EDIT_DIALOG_STYLES.progressFill}
                                        style={{ width: `${getProgressByStatus(selectedRequest.status)}%` }}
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
                                        value={selectedRequest.comment || ''}
                                        onChange={(e) => setSelectedRequest({...selectedRequest, comment: e.target.value})}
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
                                  onClick={handleUpdateRequest}
                                  className={EDIT_DIALOG_STYLES.primaryButton}
                                >
                                  Сохранить изменения
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    const confirmText = `Удалить заявку студента ${formatFullName(selectedRequest.profile)} в ${selectedRequest.university?.name_en}?`;
                                    if (window.confirm(confirmText)) {
                                      handleDeleteRequest(selectedRequest.id);
                                    }
                                  }}
                                  title="Удалить заявку"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </>
                          )}
                        </DialogContent>
                      </Dialog>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer info - always at bottom */}
            <div className="text-xs text-muted-foreground text-center py-2 border-t bg-background" style={{flexShrink: 0}}>
              Показано {filteredRequests.length} из {requests.length} заявок
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
