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
  Plus,
  User,
  ChevronUp,
  ChevronDown,
  FileText,
  MessageSquare,
  Trash2,
  Car,
  MapPin,
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { EDIT_DIALOG_STYLES } from "@/styles/editDialogStyles";
import { logAdminActivity } from "@/lib/activityLog";
import { getTransferNotification, getEntityLink } from "@/utils/notificationTemplates";

// Helper function to format full name
const formatFullName = (student: any) => {
  if (!student) return 'Не указано';
  const parts = [student.last_name, student.first_name, student.middle_name].filter(Boolean);
  return parts.join(' ');
};

// Status info for transfer requests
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

export default function AdminTransfers() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"student" | "city" | "status" | "progress">("student");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [requests, setRequests] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [universities, setUniversities] = useState<any[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [originalTransferStatus, setOriginalTransferStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newRequest, setNewRequest] = useState({
    student_id: "",
    university_city: "",
    from_location: "",
    to_location: "",
    preferred_date: "",
    attachment_url: "",
    comment: ""
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);

    const [requestsRes, studentsRes, universitiesRes] = await Promise.all([
      supabase.from('transfer_requests').select(`
        *,
        university:universities(name_en, city),
        profile:profiles!transfer_requests_student_id_fkey(first_name, last_name, middle_name)
      `).order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, first_name, last_name, middle_name').eq('role', 'student'),
      supabase.from('universities').select('id, university_id, name_en, city')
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
    if (!newRequest.student_id || !newRequest.university_city) {
      toast({ title: "Ошибка", description: "Заполните обязательные поля", variant: "destructive" });
      return;
    }

    const { data, error} = await supabase.from('transfer_requests').insert({
      student_id: newRequest.student_id,
      university_city: newRequest.university_city,
      from_location: newRequest.from_location,
      to_location: newRequest.to_location,
      preferred_date: newRequest.preferred_date || null,
      attachment_url: newRequest.attachment_url || null,
      comment: newRequest.comment,
      status: 'pending'
    }).select(`
      *,
      profile:profiles!transfer_requests_student_id_fkey(first_name, last_name),
      university:universities(name_en)
    `).single();

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      const studentName = data.profile ? `${data.profile.last_name} ${data.profile.first_name}` : 'Неизвестный студент';

      await logAdminActivity({
        actionType: 'create',
        entityType: 'transfer_request',
        entityId: data.id,
        entityName: `${studentName} → ${newRequest.university_city}`,
        details: {
          from_location: newRequest.from_location,
          to_location: newRequest.to_location
        },
      });

      // Send notification about new transfer request
      const notification = getTransferNotification('pending');
      const link = getEntityLink("transfer");

      try {
        await supabase.functions.invoke("send-notification", {
          body: {
            user_id: newRequest.student_id,
            entity_type: "transfer",
            entity_id: data.id,
            title: notification.title,
            message: notification.message,
            link: link,
          },
        });
      } catch (notificationError) {
        console.error("Failed to send transfer notification:", notificationError);
        // Don't block the creation if notification fails
      }

      toast({ title: "Успешно", description: "Заявка создана" });
      setShowCreateDialog(false);
      setNewRequest({
        student_id: "",
        university_city: "",
        from_location: "",
        to_location: "",
        preferred_date: "",
        attachment_url: "",
        comment: ""
      });
      fetchData();
    }
  };

  const handleUpdateRequest = async () => {
    if (!selectedRequest) return;

    const { error } = await supabase
      .from('transfer_requests')
      .update({
        status: selectedRequest.status,
        university_city: selectedRequest.university_city,
        from_location: selectedRequest.from_location,
        to_location: selectedRequest.to_location,
        preferred_date: selectedRequest.preferred_date,
        attachment_url: selectedRequest.attachment_url,
        comment: selectedRequest.comment,
        enabled_for_student: selectedRequest.enabled_for_student
      })
      .eq('id', selectedRequest.id);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      const studentName = formatFullName(selectedRequest.profile);

      await logAdminActivity({
        actionType: 'edit',
        entityType: 'transfer_request',
        entityId: selectedRequest.id,
        entityName: `${studentName} → ${selectedRequest.university_city}`,
        details: {
          status: selectedRequest.status,
        },
      });

      // Send notification if status changed
      if (originalTransferStatus && originalTransferStatus !== selectedRequest.status) {
        const notification = getTransferNotification(selectedRequest.status);
        const link = getEntityLink("transfer");

        try {
          await supabase.functions.invoke("send-notification", {
            body: {
              user_id: selectedRequest.student_id,
              entity_type: "transfer",
              entity_id: selectedRequest.id,
              title: notification.title,
              message: notification.message,
              link: link,
            },
          });
        } catch (notificationError) {
          console.error("Failed to send transfer notification:", notificationError);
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

    const { error } = await supabase
      .from('transfer_requests')
      .delete()
      .eq('id', requestId);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      await logAdminActivity({
        actionType: 'delete',
        entityType: 'transfer_request',
        entityId: requestId,
        entityName: `${studentName} → ${req?.university_city}`,
        details: req ? { status: req.status } : undefined,
      });

      toast({ title: "Успешно", description: "Заявка удалена" });
      setSelectedRequest(null);
      fetchData();
    }
  };

  const handleSortClick = (field: "student" | "city" | "status" | "progress") => {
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
        req.university_city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.from_location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.to_location?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "all" || req.status === statusFilter;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      let compareResult = 0;
      if (sortBy === "student") {
        const nameA = formatFullName(a.profile);
        const nameB = formatFullName(b.profile);
        compareResult = nameA.localeCompare(nameB);
      } else if (sortBy === "city") {
        compareResult = (a.university_city || "").localeCompare(b.university_city || "");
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
    <AdminLayout currentPage="transfers">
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
                  <DialogTitle>Новая заявка на трансфер</DialogTitle>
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
                    <Label>Город университета *</Label>
                    <Input
                      placeholder="Например: Харбин, Пекин"
                      value={newRequest.university_city}
                      onChange={(e) => setNewRequest({...newRequest, university_city: e.target.value})}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Откуда</Label>
                      <Input
                        placeholder="Место отправления"
                        value={newRequest.from_location}
                        onChange={(e) => setNewRequest({...newRequest, from_location: e.target.value})}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Куда</Label>
                      <Input
                        placeholder="Место назначения"
                        value={newRequest.to_location}
                        onChange={(e) => setNewRequest({...newRequest, to_location: e.target.value})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Дата трансфера</Label>
                    <Input
                      type="date"
                      value={newRequest.preferred_date}
                      onChange={(e) => setNewRequest({...newRequest, preferred_date: e.target.value})}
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
                placeholder="Поиск по студенту, городу или маршруту..."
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
                <SelectItem value="completed">Завершено</SelectItem>
                <SelectItem value="rejected">Отклонено</SelectItem>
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
                  onClick={() => handleSortClick("city")}
                  className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer text-left"
                >
                  Город / Маршрут
                  <div className="w-3 h-3">
                    {sortBy === "city" ? (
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
                    const statusInfo = getTransferStatusInfo(req.status);
                    return (
                      <Dialog key={req.id}>
                        <DialogTrigger asChild>
                          <Card
                            className="p-0 hover:shadow-md transition-all duration-200 hover:border-primary/20 cursor-pointer"
                            onClick={() => {
                              setSelectedRequest(req);
                              setOriginalTransferStatus(req.status);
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

                              {/* Город / Маршрут */}
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <MapPin className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                  <p className="font-medium text-sm truncate" title={req.university_city}>
                                    {req.university_city || 'Не указано'}
                                  </p>
                                </div>
                                <p className="text-sm text-muted-foreground truncate" title={`${req.from_location || '?'} → ${req.to_location || '?'}`}>
                                  {req.from_location || '?'} → {req.to_location || '?'}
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
                              Редактирование заявки на трансфер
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

                                        {/* Откуда */}
                                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                                          <Label className={EDIT_DIALOG_STYLES.label}>Откуда</Label>
                                          <Input
                                            placeholder="Место отправления"
                                            value={selectedRequest.from_location || ''}
                                            onChange={(e) => setSelectedRequest({...selectedRequest, from_location: e.target.value})}
                                            className={EDIT_DIALOG_STYLES.input}
                                          />
                                        </div>

                                        {/* Дата трансфера */}
                                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                                          <Label className={EDIT_DIALOG_STYLES.label}>Дата трансфера</Label>
                                          <Input
                                            type="date"
                                            value={selectedRequest.preferred_date || ''}
                                            onChange={(e) => setSelectedRequest({...selectedRequest, preferred_date: e.target.value})}
                                            className={EDIT_DIALOG_STYLES.input}
                                          />
                                        </div>
                                      </div>

                                      {/* Правая колонка */}
                                      <div className={EDIT_DIALOG_STYLES.verticalStack}>
                                        {/* Город университета */}
                                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                                          <Label className={EDIT_DIALOG_STYLES.label}>Город университета</Label>
                                          <div className="relative">
                                            <MapPin className={EDIT_DIALOG_STYLES.inputIcon} />
                                            <Input
                                              value={selectedRequest.university_city || ''}
                                              onChange={(e) => setSelectedRequest({...selectedRequest, university_city: e.target.value})}
                                              placeholder="Например: Харбин"
                                              className={EDIT_DIALOG_STYLES.inputWithIcon}
                                            />
                                          </div>
                                        </div>

                                        {/* Куда */}
                                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                                          <Label className={EDIT_DIALOG_STYLES.label}>Куда</Label>
                                          <Input
                                            placeholder="Место назначения"
                                            value={selectedRequest.to_location || ''}
                                            onChange={(e) => setSelectedRequest({...selectedRequest, to_location: e.target.value})}
                                            className={EDIT_DIALOG_STYLES.input}
                                          />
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
                                              <SelectItem value="completed">Завершено</SelectItem>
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
                                          {getTransferStatusInfo(selectedRequest.status).emoji}
                                        </span>
                                        <div>
                                          <span className={EDIT_DIALOG_STYLES.progressLabel}>
                                            {getTransferStatusInfo(selectedRequest.status).label}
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
                                    const confirmText = `Удалить заявку студента ${formatFullName(selectedRequest.profile)} в ${selectedRequest.university_city}?`;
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
