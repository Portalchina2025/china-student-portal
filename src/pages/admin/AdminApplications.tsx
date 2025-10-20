import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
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
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { getApplicationStatusInfo } from "@/lib/applicationStatus";

// Helper function to format full name
const formatFullName = (student: any) => {
  if (!student) return 'Не указано';
  const parts = [student.last_name, student.first_name, student.middle_name].filter(Boolean);
  return parts.join(' ');
};

export default function AdminApplications() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [universityFilter, setUniversityFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"student" | "university" | "status" | "priority">("student");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [applications, setApplications] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [universities, setUniversities] = useState<any[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newApplication, setNewApplication] = useState({
    student_id: "",
    university_id: "",
    program: "",
    priority: "medium"
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    
    const [appsRes, studentsRes, universitiesRes] = await Promise.all([
      supabase.from('applications').select(`
        *,
        university:universities(name_en),
        student:profiles!applications_student_id_fkey(first_name, last_name, middle_name)
      `).order('created_at', { ascending: false }),
      supabase.from('profiles').select('id, first_name, last_name, middle_name').eq('role', 'student'),
      supabase.from('universities').select('id, university_id, name_en')
    ]);

    if (appsRes.error) {
      toast({ title: "Ошибка", description: appsRes.error.message, variant: "destructive" });
    } else {
      setApplications(appsRes.data || []);
    }

    if (!studentsRes.error) setStudents(studentsRes.data || []);
    if (!universitiesRes.error) {
      // Сортируем университеты по university_id как число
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

    const { error } = await supabase.from('applications').insert(newApplication);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Заявка создана" });
      setShowCreateDialog(false);
      setNewApplication({ student_id: "", university_id: "", program: "", priority: "medium" });
      fetchData();
    }
  };

  const handleUpdateApplication = async () => {
    if (!selectedApplication) return;

    const { error } = await supabase
      .from('applications')
      .update({
        status: selectedApplication.status,
        priority: selectedApplication.priority,
        manager_comment: selectedApplication.manager_comment
      })
      .eq('id', selectedApplication.id);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Заявка обновлена" });
      fetchData();
    }
  };


  const getPriorityColor = (priority: string) => {
    const colors = {
      high: "text-red-600",
      medium: "text-yellow-600",
      low: "text-green-600"
    };
    return colors[priority as keyof typeof colors] || colors.medium;
  };

  const getPriorityLabel = (priority: string) => {
    const labels = {
      high: "Высокий",
      medium: "Средний",
      low: "Низкий"
    };
    return labels[priority as keyof typeof labels] || "Средний";
  };

  const handleSortClick = (field: "student" | "university" | "status" | "priority") => {
    if (sortBy === field) {
      // Toggle between asc, desc, and off
      if (sortOrder === "asc") {
        setSortOrder("desc");
      } else if (sortOrder === "desc") {
        // Turn off sorting - go back to default (student asc)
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
      const studentFullName = formatFullName(app.student);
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
        const nameA = formatFullName(a.student);
        const nameB = formatFullName(b.student);
        compareResult = nameA.localeCompare(nameB);
      } else if (sortBy === "university") {
        compareResult = (a.university?.name_en || "").localeCompare(b.university?.name_en || "");
      } else if (sortBy === "status") {
        compareResult = a.status.localeCompare(b.status);
      } else if (sortBy === "priority") {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        compareResult = (priorityOrder[a.priority as keyof typeof priorityOrder] || 2) - (priorityOrder[b.priority as keyof typeof priorityOrder] || 2);
      }
      return sortOrder === "asc" ? compareResult : -compareResult;
    });

  return (
    <AdminLayout currentPage="applications">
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
                    <Select value={newApplication.student_id} onValueChange={(v) => setNewApplication({...newApplication, student_id: v})}>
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
                    <Select value={newApplication.university_id} onValueChange={(v) => setNewApplication({...newApplication, university_id: v})}>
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
                    <Label>Программа</Label>
                    <Input
                      placeholder="Название программы"
                      value={newApplication.program}
                      onChange={(e) => setNewApplication({...newApplication, program: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Приоритет</Label>
                    <Select value={newApplication.priority} onValueChange={(v) => setNewApplication({...newApplication, priority: v})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">Высокий</SelectItem>
                        <SelectItem value="medium">Средний</SelectItem>
                        <SelectItem value="low">Низкий</SelectItem>
                      </SelectContent>
                    </Select>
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
          <div className="border rounded-lg overflow-hidden flex flex-col" style={{height: "calc(100vh - 240px)", gap: 0}}>
            {/* Header */}
            {filteredApplications.length > 0 && (
              <div className="grid gap-4 px-4 py-2 text-xs font-bold text-foreground uppercase tracking-wider border-b bg-background" style={{gridTemplateColumns: "1.5fr 2fr 1fr 0.8fr 0.8fr", flexShrink: 0}}>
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
                  onClick={() => handleSortClick("priority")}
                  className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer text-left"
                >
                  Приоритет
                  <div className="w-3 h-3">
                    {sortBy === "priority" ? (
                      sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3 opacity-30" />
                    )}
                  </div>
                </button>
                <div className="text-left">Прогресс</div>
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
                            onClick={() => setSelectedApplication(app)}
                          >
                            <div
                              className="grid gap-4 p-4 items-center"
                              style={{gridTemplateColumns: "1.5fr 2fr 1fr 0.8fr 0.8fr"}}
                            >
                              {/* Студент */}
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                                  <User className="h-5 w-5 text-primary" />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium text-sm leading-tight truncate" title={formatFullName(app.student)}>
                                    {formatFullName(app.student)}
                                  </p>
                                  <p className="text-xs text-muted-foreground">ID: {app.id.substring(0, 8)}</p>
                                </div>
                              </div>

                              {/* Университет / Программа */}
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

                              {/* Статус */}
                              <div>
                                <Badge variant={statusInfo.variant}>
                                  <statusInfo.icon className="h-3 w-3 mr-1" />
                                  {statusInfo.label}
                                </Badge>
                              </div>

                              {/* Приоритет */}
                              <div>
                                <span className={`text-sm font-medium ${getPriorityColor(app.priority)}`}>
                                  {getPriorityLabel(app.priority)}
                                </span>
                              </div>

                              {/* Прогресс */}
                              <div className="flex items-center space-x-2">
                                <div className="w-full bg-secondary rounded-full h-2 max-w-[80px]">
                                  <div
                                    className="bg-accent h-2 rounded-full transition-all duration-300"
                                    style={{ width: `${app.progress}%` }}
                                  />
                                </div>
                                <span className="text-sm text-muted-foreground whitespace-nowrap">{app.progress}%</span>
                              </div>
                            </div>
                          </Card>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>
                              Заявка: {formatFullName(selectedApplication?.student)} → {selectedApplication?.university?.name_en}
                            </DialogTitle>
                          </DialogHeader>
                          {selectedApplication && (
                            <div className="space-y-4">
                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                  <Label>Статус</Label>
                                  <Select
                                    value={selectedApplication.status}
                                    onValueChange={(v) => setSelectedApplication({...selectedApplication, status: v})}
                                  >
                                    <SelectTrigger>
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
                                <div className="space-y-2">
                                  <Label>Приоритет</Label>
                                  <Select
                                    value={selectedApplication.priority}
                                    onValueChange={(v) => setSelectedApplication({...selectedApplication, priority: v})}
                                  >
                                    <SelectTrigger>
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="high">Высокий</SelectItem>
                                      <SelectItem value="medium">Средний</SelectItem>
                                      <SelectItem value="low">Низкий</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                              <div className="space-y-2">
                                <Label>Комментарий менеджера</Label>
                                <Textarea
                                  placeholder="Добавить комментарий к заявке..."
                                  className="min-h-[100px]"
                                  value={selectedApplication.manager_comment || ''}
                                  onChange={(e) => setSelectedApplication({...selectedApplication, manager_comment: e.target.value})}
                                />
                              </div>
                              <Button onClick={handleUpdateApplication} className="bg-primary hover:bg-primary/90 text-white">
                                Сохранить изменения
                              </Button>
                            </div>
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
    </AdminLayout>
  );
}
