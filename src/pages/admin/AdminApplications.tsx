import { useEffect,useState } from "react";
import {
  Banknote,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  FileText,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  University,
  Upload,
  User,
} from "lucide-react";

import { supabase } from "@shared/api/supabase/client";
import { useToast } from "@shared/hooks/use-toast";
import { logAdminActivity } from "@shared/lib/activityLog";
import { getApplicationStatusInfo, getProgressByStatus } from "@shared/lib/applicationStatus";
import { getErrorMessage } from '@shared/lib/error';
import { getApplicationNotification, getEntityLink } from "@shared/lib/notificationTemplates";
import { EDIT_DIALOG_STYLES } from "@shared/styles/editDialogStyles";
import { formatFullName } from "@shared/types";
import { Badge } from "@shared/ui/badge";
import { Button } from "@shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@shared/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@shared/ui/dialog";
import { Input } from "@shared/ui/input";
import { Label } from "@shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@shared/ui/select";
import { Textarea } from "@shared/ui/textarea";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@shared/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@shared/ui/popover";
import { cn } from "@shared/lib/utils";
import { useDocuments } from "@entities/document";

export default function AdminApplications() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [universityFilter, setUniversityFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"student" | "university" | "status" | "progress">("student");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [applications, setApplications] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [universities, setUniversities] = useState<any[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<any>(null);
  const [originalApplicationStatus, setOriginalApplicationStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newApplication, setNewApplication] = useState({
    student_id: "",
    university_id: "",
    program: ""
  });
  const [selectedInvitationFiles, setSelectedInvitationFiles] = useState<File[]>([]);
  const [uploadedInvitationFiles, setUploadedInvitationFiles] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });
  const [studentComboboxOpen, setStudentComboboxOpen] = useState(false);
  const [universityComboboxOpen, setUniversityComboboxOpen] = useState(false);

  const { uploadDocument, documents, fetchDocuments, deleteDocument } = useDocuments(selectedApplication?.student_id);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedApplication?.student_id) {
      fetchDocuments();
    }
  }, [selectedApplication?.student_id]);

  useEffect(() => {
    const fetchApplicationInvitations = async () => {
      if (!selectedApplication?.id) {
        setUploadedInvitationFiles([]);
        return;
      }

      const { data, error } = await supabase
        .from('application_documents')
        .select(`
          document:documents(
            id,
            name,
            document_type
          )
        `)
        .eq('application_id', selectedApplication.id);

      if (!error && data) {
        const invitationDocs = data
          .filter(item => item.document?.document_type === 'invitation')
          .map(item => item.document?.name)
          .filter(Boolean);
        setUploadedInvitationFiles(invitationDocs as string[]);
      }
    };

    fetchApplicationInvitations();
  }, [documents, selectedApplication?.id]);

  const fetchData = async () => {
    setLoading(true);
    
    const [appsRes, studentsRes, universitiesRes] = await Promise.all([
      supabase.from('applications').select(`
        *,
        university:universities(name_en),
        profile:profiles!applications_student_id_fkey(first_name, last_name, middle_name)
      `).order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, first_name, last_name, middle_name').eq('role', 'student'),
      supabase.from('universities').select('id, university_id, name_en')
    ]);

    if (appsRes.error) {
      toast({ title: "Ошибка", description: appsRes.getErrorMessage(error), variant: "destructive" });
    } else {
      setApplications(appsRes.data || []);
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

  const handleCreateApplication = async () => {
    if (!newApplication.student_id || !newApplication.university_id || !newApplication.program) {
      toast({ title: "Ошибка", description: "Заполните все поля", variant: "destructive" });
      return;
    }

    const { data, error } = await supabase.from('applications').insert({
      ...newApplication,
      status: 'pending'
    }).select(`
      *,
      profile:profiles!applications_student_id_fkey(first_name, last_name),
      university:universities(name_en)
    `).single();

    if (error) {
      toast({ title: "Ошибка", description: getErrorMessage(error), variant: "destructive" });
    } else {

      const studentName = data.profile ? `${data.profile.last_name} ${data.profile.first_name}` : 'Неизвестный студент';
      const universityName = data.university?.name_en || 'Неизвестный университет';

      await logAdminActivity({
        actionType: 'create',
        entityType: 'application',
        entityId: data.id,
        entityName: `${studentName} → ${universityName}`,
        details: { program: newApplication.program },
      });

      const notification = getApplicationNotification('pending', universityName);
      const link = getEntityLink("application");

      try {
        await supabase.functions.invoke("send-notification", {
          body: {
            user_id: newApplication.student_id,
            entity_type: "application",
            entity_id: data.id,
            title: notification.title,
            message: notification.message,
            link: link,
          },
        });
      } catch (notificationError) {
        console.error("Failed to send notification:", notificationError);

      }

      toast({
        variant: "success",
        title: "Успешно", description: "Заявка создана" });
      setShowCreateDialog(false);
      setNewApplication({ student_id: "", university_id: "", program: "" });
      fetchData();
    }
  };

  const handleUpdateApplication = async () => {
    if (!selectedApplication) return;

    if (selectedApplication.status === 'invitation_received') {
      const invitationDocs = documents.filter(doc => doc.document_type === 'invitation');
      if (invitationDocs.length === 0) {
        toast({
          variant: "destructive",
          title: "Ошибка",
          description: "Для статуса 'Приглашение получено' необходимо загрузить файл приглашения"});
        return;
      }
    }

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

    if (error) {
      toast({ title: "Ошибка", description: getErrorMessage(error), variant: "destructive" });
    } else {

      const studentName = formatFullName(selectedApplication.profile);
      const universityName = selectedApplication.university?.name_en || 'Неизвестный университет';

      await logAdminActivity({
        actionType: 'edit',
        entityType: 'application',
        entityId: selectedApplication.id,
        entityName: `${studentName} → ${universityName}`,
        details: {
          status: selectedApplication.status,
          program: selectedApplication.program,
        },
      });

      if (originalApplicationStatus && originalApplicationStatus !== selectedApplication.status) {
        const notification = getApplicationNotification(selectedApplication.status, universityName);
        const link = getEntityLink("application");

        try {
          await supabase.functions.invoke("send-notification", {
            body: {
              user_id: selectedApplication.student_id,
              entity_type: "application",
              entity_id: selectedApplication.id,
              title: notification.title,
              message: notification.message,
              link: link,
            },
          });
        } catch (notificationError) {
          console.error("Failed to send notification:", notificationError);

        }
      }

      toast({
        variant: "success",
        title: "Успешно", description: "Заявка обновлена" });
      fetchData();
    }
  };

  const handleDeleteApplication = async (applicationId: string) => {

    const app = applications.find(a => a.id === applicationId);
    const studentName = app ? formatFullName(app.profile) : 'Неизвестный студент';
    const universityName = app?.university?.name_en || 'Неизвестный университет';

    try {

      const { data: linkedDocs, error: fetchError } = await supabase
        .from('application_documents')
        .select('document_id, documents(id, s3_key, s3_bucket)')
        .eq('application_id', applicationId);

      if (fetchError) {
        console.error('Failed to fetch linked documents:', fetchError);
      }

      if (linkedDocs && linkedDocs.length > 0) {
        for (const link of linkedDocs) {
          const doc = link.documents as any;
          if (doc?.s3_key && doc?.s3_bucket) {
            const { error: storageError } = await supabase.storage
              .from(doc.s3_bucket)
              .remove([doc.s3_key]);

            if (storageError) {
              console.error('Failed to delete file from storage:', storageError);
            }
          }
        }

        const documentIds = linkedDocs.map(link => link.document_id);
        const { error: docsDeleteError } = await supabase
          .from('documents')
          .delete()
          .in('id', documentIds);

        if (docsDeleteError) {
          console.error('Failed to delete documents:', docsDeleteError);
        }
      }

      const { error } = await supabase
        .from('applications')
        .delete()
        .eq('id', applicationId);

      if (error) {
        toast({ title: "Ошибка", description: getErrorMessage(error), variant: "destructive" });
      } else {

        await logAdminActivity({
          actionType: 'delete',
          entityType: 'application',
          entityId: applicationId,
          entityName: `${studentName} → ${universityName}`,
          details: app ? { program: app.program, status: app.status } : undefined,
        });

        toast({
        variant: "success",
        title: "Успешно", description: "Заявка и связанные файлы удалены" });
        setSelectedApplication(null);
        fetchData();
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error) || "Не удалось удалить заявку"});
    }
  };

  const handleSelectInvitationFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setSelectedInvitationFiles(Array.from(files));
  };

  const handleUploadInvitationFiles = async () => {
    if (selectedInvitationFiles.length === 0) return;
    if (!selectedApplication?.student_id) {
      toast({ title: "Ошибка", description: "Не указан студент", variant: "destructive" });
      return;
    }
    if (!selectedApplication?.id) {
      toast({ title: "Ошибка", description: "Не указана заявка", variant: "destructive" });
      return;
    }

    setIsUploading(true);
    setUploadProgress({ current: 0, total: selectedInvitationFiles.length });

    try {
      for (let i = 0; i < selectedInvitationFiles.length; i++) {
        const file = selectedInvitationFiles[i];

        const uploadedDoc = await uploadDocument(file, 'invitation', file.name);

        if (uploadedDoc) {
          const { error: linkError } = await supabase
            .from('application_documents')
            .insert({
              application_id: selectedApplication.id,
              document_id: uploadedDoc.id,
              is_required: false
            });

          if (linkError) {
            console.error('Error linking document to application:', linkError);
            throw linkError;
          }
        }

        setUploadProgress({ current: i + 1, total: selectedInvitationFiles.length });
      }

      toast({
        variant: "success",
        title: "Успешно", description: `Загружено файлов: ${selectedInvitationFiles.length}` });

      setSelectedInvitationFiles([]);
      setUploadProgress({ current: 0, total: 0 });

      await fetchDocuments();
    } catch (error) {
      toast({ title: "Ошибка", description: "Не удалось загрузить файлы", variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveInvitationFile = async (fileName: string) => {
    if (!selectedApplication?.id) return;

    try {

      const { data, error } = await supabase
        .from('application_documents')
        .select(`
          document:documents(
            id,
            name,
            document_type,
            s3_key
          )
        `)
        .eq('application_id', selectedApplication.id);

      if (error) throw error;

      const docItem = data?.find(item =>
        item.document?.document_type === 'invitation' &&
        item.document?.name === fileName
      );

      if (!docItem?.document) return;

      await deleteDocument(docItem.document.id, docItem.document.s3_key, false);

    } catch (error) {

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

  const filteredApplications = applications
    .filter(app => {
      const studentFullName = formatFullName(app.profile);
      const matchesSearch =
        studentFullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.university?.name_en?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        app.program?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = statusFilter === "all" || app.status === statusFilter;
      const matchesUniversity = universityFilter === "all" || app.university_id === universityFilter;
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
                  <DialogTitle>Новая заявка</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Студент</Label>
                    <Popover open={studentComboboxOpen} onOpenChange={setStudentComboboxOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={studentComboboxOpen}
                          className="w-full justify-between font-normal"
                        >
                          {newApplication.student_id
                            ? formatFullName(students.find(s => s.id === newApplication.student_id))
                            : "Поиск студента..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[400px] p-0">
                        <Command>
                          <CommandInput placeholder="Поиск по имени студента..." />
                          <CommandList>
                            <CommandEmpty>Студент не найден</CommandEmpty>
                            <CommandGroup>
                              {students.map(s => (
                                <CommandItem
                                  key={s.id}
                                  value={formatFullName(s)}
                                  onSelect={() => {
                                    setNewApplication({...newApplication, student_id: s.id});
                                    setStudentComboboxOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      newApplication.student_id === s.id ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {formatFullName(s)}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-2">
                    <Label>Университет</Label>
                    <Popover open={universityComboboxOpen} onOpenChange={setUniversityComboboxOpen}>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          role="combobox"
                          aria-expanded={universityComboboxOpen}
                          className="w-full justify-between font-normal"
                        >
                          {newApplication.university_id
                            ? (() => {
                                const uni = universities.find(u => u.id === newApplication.university_id);
                                return uni ? `${uni.university_id} - ${uni.name_en}` : "Выберите университет";
                              })()
                            : "Поиск университета..."}
                          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-[400px] p-0">
                        <Command>
                          <CommandInput placeholder="Поиск по названию или ID..." />
                          <CommandList>
                            <CommandEmpty>Университет не найден</CommandEmpty>
                            <CommandGroup>
                              {universities.map(u => (
                                <CommandItem
                                  key={u.id}
                                  value={`${u.university_id} ${u.name_en}`}
                                  onSelect={() => {
                                    setNewApplication({...newApplication, university_id: u.id});
                                    setUniversityComboboxOpen(false);
                                  }}
                                >
                                  <Check
                                    className={cn(
                                      "mr-2 h-4 w-4",
                                      newApplication.university_id === u.id ? "opacity-100" : "opacity-0"
                                    )}
                                  />
                                  {u.university_id} - {u.name_en}
                                </CommandItem>
                              ))}
                            </CommandGroup>
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="space-y-2">
                    <Label>Программа</Label>
                    <Input
                      placeholder="Название программы"
                      value={newApplication.program}
                      onChange={(e) => setNewApplication({...newApplication, program: e.target.value})}
                    />
                  </div>
                  <Button className="w-full bg-primary hover:bg-primary/90 text-white" onClick={handleCreateApplication}>Создать</Button>
                </div>
              </DialogContent>
            </Dialog>

            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Поиск по студенту, университету или программе..."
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
                <SelectItem value="documents_requested">Запрос доп. документов</SelectItem>
                <SelectItem value="documents_accepted">Документы приняты</SelectItem>
                <SelectItem value="preliminary_admission">Предварительное зачисление</SelectItem>
                <SelectItem value="invitation_received">Приглашение получено</SelectItem>
                <SelectItem value="rejected">Заявка отклонена</SelectItem>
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
          <div className="border rounded-lg overflow-hidden flex flex-col" style={{height: "calc(100vh - 180px)", gap: 0}}>
            {/* Header */}
            {filteredApplications.length > 0 && (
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
                  Университет / Программа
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
              {filteredApplications.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center py-12">
                    <div className="text-lg font-medium mb-2">Заявки не найдены</div>
                    <p className="text-sm text-muted-foreground">Попробуйте изменить фильтры или создайте новую заявку</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 p-2">
                  {filteredApplications.map((app) => {
                    const statusInfo = getApplicationStatusInfo(app.status);
                    return (
                      <Dialog key={app.id}>
                        <DialogTrigger asChild>
                          <Card
                            className="p-0 hover:shadow-md transition-all duration-200 hover:border-primary/20 cursor-pointer"
                            onClick={() => {
                              setSelectedApplication(app);
                              setOriginalApplicationStatus(app.status);
                            }}
                          >
                            <div
                              className="grid gap-4 p-4 items-center"
                              style={{gridTemplateColumns: "1.5fr 2fr 1fr 0.8fr"}}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                                  <User className="h-5 w-5 text-primary" />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium text-sm leading-tight truncate" title={formatFullName(app.profile)}>
                                    {formatFullName(app.profile)}
                                  </p>
                                  <p className="text-xs text-muted-foreground">ID: {app.id.substring(0, 8)}</p>
                                </div>
                              </div>

                              <div className="min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                  <University className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                  <p className="font-medium text-sm truncate" title={app.university?.name_en}>
                                    {app.university?.name_en || 'Не указано'}
                                  </p>
                                </div>
                                <p className="text-sm text-muted-foreground truncate" title={app.program}>
                                  {app.program}
                                </p>
                              </div>

                              <div>
                                <Badge variant={statusInfo.variant}>
                                  {statusInfo.label}
                                </Badge>
                              </div>

                              <div className="flex items-center space-x-2">
                                <div className="w-full bg-secondary rounded-full h-2 max-w-[80px]">
                                  <div
                                    className="bg-accent h-2 rounded-full transition-all duration-300"
                                    style={{ width: `${getProgressByStatus(app.status)}%` }}
                                  />
                                </div>
                                <span className="text-sm text-muted-foreground whitespace-nowrap">{getProgressByStatus(app.status)}%</span>
                              </div>
                            </div>
                          </Card>
                        </DialogTrigger>
                        <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
                          <DialogHeader>
                            <DialogTitle>
                              Редактирование заявки
                            </DialogTitle>
                          </DialogHeader>
                          {selectedApplication && (
                            <>
                              <div className={EDIT_DIALOG_STYLES.scrollableArea}>

                                <Card className={EDIT_DIALOG_STYLES.card}>
                                  <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                                    <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                                      <FileText className={EDIT_DIALOG_STYLES.icon} />
                                      <span>Основная информация</span>
                                    </CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>

                                      <div className={EDIT_DIALOG_STYLES.verticalStack}>
                                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                                          <Label className={EDIT_DIALOG_STYLES.label}>Студент</Label>
                                          <div className="relative">
                                            <User className={EDIT_DIALOG_STYLES.inputIcon} />
                                            <Input
                                              value={formatFullName(selectedApplication.profile)}
                                              readOnly
                                              className={EDIT_DIALOG_STYLES.inputWithIcon}
                                            />
                                          </div>
                                        </div>

                                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                                          <Label className={EDIT_DIALOG_STYLES.label}>Направление обучения</Label>
                                          <Input
                                            placeholder="Название программы"
                                            value={selectedApplication.program || ''}
                                            onChange={(e) => setSelectedApplication({...selectedApplication, program: e.target.value})}
                                            className={EDIT_DIALOG_STYLES.input}
                                          />
                                        </div>
                                      </div>

                                      <div className={EDIT_DIALOG_STYLES.verticalStack}>
                                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                                          <Label className={EDIT_DIALOG_STYLES.label}>Университет</Label>
                                          <div className="relative">
                                            <University className={EDIT_DIALOG_STYLES.inputIcon} />
                                            <Input
                                              value={selectedApplication.university?.name_en || 'Не указано'}
                                              readOnly
                                              className={EDIT_DIALOG_STYLES.inputWithIcon}
                                            />
                                          </div>
                                        </div>

                                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                                          <Label className={EDIT_DIALOG_STYLES.label}>Статус</Label>
                                          <Select
                                            value={selectedApplication.status}
                                            onValueChange={(v) => setSelectedApplication({...selectedApplication, status: v})}
                                          >
                                            <SelectTrigger className={EDIT_DIALOG_STYLES.input}>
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
                                    </div>

                                    {selectedApplication.status === 'invitation_received' && (
                                      <div className={EDIT_DIALOG_STYLES.fieldWrapper + " mt-4 pt-4 border-t"}>
                                        <Label className={EDIT_DIALOG_STYLES.label}>Файлы приглашения (обязательно)</Label>

                                        <Input
                                          type="file"
                                          accept=".pdf,.jpg,.jpeg,.png"
                                          multiple
                                          className={EDIT_DIALOG_STYLES.input}
                                          onChange={handleSelectInvitationFiles}
                                          disabled={isUploading}
                                        />

                                        {selectedInvitationFiles.length > 0 && (
                                          <div className="mt-3 space-y-2">
                                            <Label className="text-xs text-muted-foreground">Выбрано файлов:</Label>
                                            {selectedInvitationFiles.map((file, idx) => (
                                              <p key={idx} className="text-sm text-muted-foreground">
                                                {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                                              </p>
                                            ))}
                                            <p className="text-sm font-medium text-foreground mt-2">
                                              Всего файлов: {selectedInvitationFiles.length}
                                            </p>
                                          </div>
                                        )}

                                        {isUploading && uploadProgress.total > 0 && (
                                          <div className="space-y-2 mt-3">
                                            <div className="flex items-center justify-between text-sm">
                                              <span className="text-muted-foreground">Загрузка файлов...</span>
                                              <span className="font-medium">{uploadProgress.current} / {uploadProgress.total}</span>
                                            </div>
                                            <div className="w-full bg-secondary rounded-full h-2">
                                              <div
                                                className="bg-accent h-2 rounded-full transition-all duration-300"
                                                style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
                                              />
                                            </div>
                                          </div>
                                        )}

                                        <Button
                                          type="button"
                                          onClick={handleUploadInvitationFiles}
                                          disabled={selectedInvitationFiles.length === 0 || isUploading}
                                          className="w-full bg-primary hover:bg-primary/90 text-white mt-3"
                                        >
                                          <Upload className="h-4 w-4 mr-2" />
                                          {isUploading
                                            ? `Загрузка ${uploadProgress.current}/${uploadProgress.total}...`
                                            : `Загрузить ${selectedInvitationFiles.length > 0 ? `(${selectedInvitationFiles.length})` : 'файлы'}`
                                          }
                                        </Button>

                                        {uploadedInvitationFiles.length > 0 && (
                                          <div className="mt-4 space-y-2">
                                            <Label className="text-xs text-muted-foreground">Загруженные файлы:</Label>
                                            {uploadedInvitationFiles.map((fileName, index) => (
                                              <div key={index} className="flex items-center justify-between p-2 bg-muted/30 rounded border">
                                                <div className="flex items-center gap-2">
                                                  <FileText className="h-4 w-4 text-muted-foreground" />
                                                  <span className="text-sm">{fileName}</span>
                                                </div>
                                                <Button
                                                  type="button"
                                                  variant="ghost"
                                                  size="sm"
                                                  className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                                                  onClick={() => handleRemoveInvitationFile(fileName)}
                                                >
                                                  <Trash2 className="h-3 w-3" />
                                                </Button>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </CardContent>
                                </Card>

                                <Card className={EDIT_DIALOG_STYLES.cardAccentBorder}>
                                  <CardContent className={EDIT_DIALOG_STYLES.progressContainer}>
                                    <div className={EDIT_DIALOG_STYLES.progressText}>
                                      <div className="flex items-center gap-2">
                                        <span className="text-2xl" role="img" aria-label="status">
                                          {getApplicationStatusInfo(selectedApplication.status).emoji}
                                        </span>
                                        <div>
                                          <span className={EDIT_DIALOG_STYLES.progressLabel}>
                                            {getApplicationStatusInfo(selectedApplication.status).label}
                                          </span>
                                          <p className="text-xs text-muted-foreground mt-0.5">
                                            Прогресс оформления заявки
                                          </p>
                                        </div>
                                      </div>
                                      <span className={EDIT_DIALOG_STYLES.progressValue}>
                                        {getProgressByStatus(selectedApplication.status)}%
                                      </span>
                                    </div>
                                    <div className={EDIT_DIALOG_STYLES.progressBg}>
                                      <div
                                        className={EDIT_DIALOG_STYLES.progressFill}
                                        style={{ width: `${getProgressByStatus(selectedApplication.status)}%` }}
                                      />
                                    </div>
                                  </CardContent>
                                </Card>

                                <Card className={EDIT_DIALOG_STYLES.card}>
                                  <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                                    <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                                      <Banknote className={EDIT_DIALOG_STYLES.icon} />
                                      <span>Дополнительная информация</span>
                                    </CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>

                                      <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                                        <Label className={EDIT_DIALOG_STYLES.label}>Расходы на вуз</Label>
                                        <textarea
                                          placeholder="Информация о расходах на обучение..."
                                          value={selectedApplication.university_expenses || ''}
                                          onChange={(e) => setSelectedApplication({...selectedApplication, university_expenses: e.target.value})}
                                          className={EDIT_DIALOG_STYLES.textarea}
                                        />
                                      </div>

                                      <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                                        <Label className={EDIT_DIALOG_STYLES.label}>Комментарий (виден всем)</Label>
                                        <textarea
                                          placeholder="Добавить комментарий к заявке..."
                                          value={selectedApplication.manager_comment || ''}
                                          onChange={(e) => setSelectedApplication({...selectedApplication, manager_comment: e.target.value})}
                                          className={EDIT_DIALOG_STYLES.textarea}
                                        />
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              </div>

                              <div className={EDIT_DIALOG_STYLES.actionButtons}>
                                <Button
                                  onClick={handleUpdateApplication}
                                  className={EDIT_DIALOG_STYLES.primaryButton}
                                >
                                  Сохранить изменения
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => {
                                    const confirmText = `Удалить заявку студента ${formatFullName(selectedApplication.profile)} в ${selectedApplication.university?.name_en}?`;
                                    if (window.confirm(confirmText)) {
                                      handleDeleteApplication(selectedApplication.id);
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
              Показано {filteredApplications.length} из {applications.length} заявок
            </div>
          </div>
        )}
      </div>
    
  );
}
