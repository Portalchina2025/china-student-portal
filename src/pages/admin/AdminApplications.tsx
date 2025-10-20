import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  Filter,
  Edit,
  Eye,
  CheckCircle,
  Clock,
  XCircle,
  University,
  Plus,
  FileText,
  Download,
  Upload,
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useDocuments } from "@/hooks/useDocuments";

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
  const [sortBy, setSortBy] = useState<"date" | "status" | "university">("date");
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

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: { variant: "secondary" as const, label: "На рассмотрении", icon: Clock },
      approved: { variant: "default" as const, label: "Одобрено", icon: CheckCircle },
      review: { variant: "outline" as const, label: "На проверке", icon: Edit },
      rejected: { variant: "destructive" as const, label: "Отклонено", icon: XCircle }
    };
    return variants[status as keyof typeof variants] || variants.pending;
  };

  const getPriorityColor = (priority: string) => {
    const colors = {
      high: "text-red-600",
      medium: "text-yellow-600",
      low: "text-green-600"
    };
    return colors[priority as keyof typeof colors] || colors.medium;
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
      if (sortBy === "date") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      } else if (sortBy === "status") {
        return a.status.localeCompare(b.status);
      } else {
        return (a.university?.name_en || "").localeCompare(b.university?.name_en || "");
      }
    });

  return (
    <AdminLayout currentPage="applications">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Заявки</h1>
            <p className="text-muted-foreground">Управление заявками на поступление</p>
          </div>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button>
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
                <Button className="w-full" onClick={handleCreateApplication}>Создать</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Поиск по студенту, университету или программе..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-48">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Статус" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все статусы</SelectItem>
                  <SelectItem value="pending">На рассмотрении</SelectItem>
                  <SelectItem value="review">На проверке</SelectItem>
                  <SelectItem value="approved">Одобрено</SelectItem>
                  <SelectItem value="rejected">Отклонено</SelectItem>
                </SelectContent>
              </Select>
              <Select value={universityFilter} onValueChange={setUniversityFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Университет" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все</SelectItem>
                  {universities.map((uni) => (
                    <SelectItem key={uni.id} value={uni.id}>
                      {uni.name_en}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Сортировка" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">По дате</SelectItem>
                  <SelectItem value="status">По статусу</SelectItem>
                  <SelectItem value="university">По ВУЗу</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Список заявок ({filteredApplications.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Студент</TableHead>
                  <TableHead>Университет / Программа</TableHead>
                  <TableHead>Статус</TableHead>
                  <TableHead>Приоритет</TableHead>
                  <TableHead>Прогресс</TableHead>
                  <TableHead>Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">Загрузка...</TableCell>
                  </TableRow>
                ) : filteredApplications.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">Заявки не найдены</TableCell>
                  </TableRow>
                ) : (
                  filteredApplications.map((app) => {
                    const statusInfo = getStatusBadge(app.status);
                    return (
                      <TableRow key={app.id}>
                        <TableCell>
                          <div>
                            <p className="font-medium">{formatFullName(app.student)}</p>
                            <p className="text-sm text-muted-foreground">ID: {app.id.substring(0, 8)}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="flex items-center">
                              <University className="h-4 w-4 mr-2 text-muted-foreground" />
                              <p className="font-medium">{app.university?.name_en || 'Не указано'}</p>
                            </div>
                            <p className="text-sm text-muted-foreground">{app.program}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusInfo.variant}>
                            <statusInfo.icon className="h-3 w-3 mr-1" />
                            {statusInfo.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className={`text-sm font-medium ${getPriorityColor(app.priority)}`}>
                            {app.priority === 'high' ? 'Высокий' : 
                             app.priority === 'medium' ? 'Средний' : 'Низкий'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <div className="w-full bg-secondary rounded-full h-2 max-w-[80px]">
                              <div
                                className="bg-accent h-2 rounded-full transition-all duration-300"
                                style={{ width: `${app.progress}%` }}
                              />
                            </div>
                            <span className="text-sm text-muted-foreground">{app.progress}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button 
                                size="sm" 
                                variant="ghost" 
                                onClick={() => setSelectedApplication(app)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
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
                                          <SelectItem value="review">На проверке</SelectItem>
                                          <SelectItem value="approved">Одобрено</SelectItem>
                                          <SelectItem value="rejected">Отклонено</SelectItem>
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
                                  <Button onClick={handleUpdateApplication}>Сохранить изменения</Button>
                                </div>
                              )}
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
