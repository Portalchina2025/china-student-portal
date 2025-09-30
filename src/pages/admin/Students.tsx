import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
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
  Eye,
  Mail,
  Phone,
  MapPin,
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function AdminStudents() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select(`
        *,
        dormitory_requests(id, status, enabled_for_student),
        transfer_requests(id, status, enabled_for_student)
      `)
      .eq('role', 'student')
      .order('created_at', { ascending: false });

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      setStudents(data || []);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!selectedStudent) return;
    
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: selectedStudent.full_name,
        email: selectedStudent.email,
        phone: selectedStudent.phone,
        city: selectedStudent.city,
        comment: selectedStudent.comment
      })
      .eq('id', selectedStudent.id);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Профиль обновлен" });
      setEditMode(false);
      fetchStudents();
    }
  };

  const toggleService = async (studentId: string, service: 'dormitory' | 'transfer', enabled: boolean) => {
    const table = service === 'dormitory' ? 'dormitory_requests' : 'transfer_requests';
    
    const { error } = await supabase
      .from(table)
      .update({ enabled_for_student: enabled })
      .eq('student_id', studentId);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: `Услуга ${enabled ? 'включена' : 'отключена'}` });
      fetchStudents();
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      active: { variant: "default" as const, label: "Активный" },
      pending: { variant: "secondary" as const, label: "Ожидает" },
      completed: { variant: "outline" as const, label: "Завершено" }
    };
    return variants[status as keyof typeof variants] || variants.pending;
  };

  const filteredStudents = students.filter(student =>
    student.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.city?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <AdminLayout currentPage="students">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Студенты</h1>
          <p className="text-muted-foreground">Управление профилями абитуриентов</p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Список студентов</CardTitle>
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Поиск студентов..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-80"
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Студент</TableHead>
                  <TableHead>Контакты</TableHead>
                  <TableHead>Город</TableHead>
                  <TableHead>Статус</TableHead>
                  <TableHead>Прогресс</TableHead>
                  <TableHead>Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">Загрузка...</TableCell>
                  </TableRow>
                ) : filteredStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">Студенты не найдены</TableCell>
                  </TableRow>
                ) : (
                  filteredStudents.map((student) => (
                    <TableRow key={student.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{student.full_name}</p>
                          <p className="text-sm text-muted-foreground">{student.birth_date}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center text-sm">
                            <Mail className="h-3 w-3 mr-1 text-muted-foreground" />
                            {student.email}
                          </div>
                          <div className="flex items-center text-sm">
                            <Phone className="h-3 w-3 mr-1 text-muted-foreground" />
                            {student.phone}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center text-sm">
                          <MapPin className="h-3 w-3 mr-1 text-muted-foreground" />
                          {student.city}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge {...getStatusBadge(student.status)}>
                          {getStatusBadge(student.status).label}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <div className="w-full bg-secondary rounded-full h-2 max-w-[100px]">
                            <div
                              className="bg-accent h-2 rounded-full transition-all duration-300"
                              style={{ width: `${student.progress}%` }}
                            />
                          </div>
                          <span className="text-sm text-muted-foreground">{student.progress}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm" variant="ghost" onClick={() => setSelectedStudent(student)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Профиль: {selectedStudent?.full_name}</DialogTitle>
                            </DialogHeader>
                            {selectedStudent && (
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <Label>ФИО</Label>
                                    <Input 
                                      value={selectedStudent.full_name} 
                                      readOnly={!editMode}
                                      onChange={(e) => setSelectedStudent({...selectedStudent, full_name: e.target.value})}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Email</Label>
                                    <Input 
                                      value={selectedStudent.email} 
                                      readOnly={!editMode}
                                      onChange={(e) => setSelectedStudent({...selectedStudent, email: e.target.value})}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Телефон</Label>
                                    <Input 
                                      value={selectedStudent.phone} 
                                      readOnly={!editMode}
                                      onChange={(e) => setSelectedStudent({...selectedStudent, phone: e.target.value})}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Город</Label>
                                    <Input 
                                      value={selectedStudent.city} 
                                      readOnly={!editMode}
                                      onChange={(e) => setSelectedStudent({...selectedStudent, city: e.target.value})}
                                    />
                                  </div>
                                </div>
                                
                                <div className="space-y-2">
                                  <Label>Комментарий менеджера</Label>
                                  <Textarea 
                                    value={selectedStudent.comment || ''} 
                                    readOnly={!editMode}
                                    className="min-h-[100px]"
                                    onChange={(e) => setSelectedStudent({...selectedStudent, comment: e.target.value})}
                                  />
                                </div>

                                <Card>
                                  <CardHeader>
                                    <CardTitle className="text-base">Дополнительные услуги</CardTitle>
                                  </CardHeader>
                                  <CardContent className="space-y-3">
                                    <div className="flex items-center justify-between">
                                      <Label>Общежитие</Label>
                                      <Switch 
                                        checked={selectedStudent.dormitory_requests?.[0]?.enabled_for_student || false}
                                        onCheckedChange={(checked) => toggleService(selectedStudent.id, 'dormitory', checked)}
                                      />
                                    </div>
                                    <div className="flex items-center justify-between">
                                      <Label>Трансфер</Label>
                                      <Switch 
                                        checked={selectedStudent.transfer_requests?.[0]?.enabled_for_student || false}
                                        onCheckedChange={(checked) => toggleService(selectedStudent.id, 'transfer', checked)}
                                      />
                                    </div>
                                  </CardContent>
                                </Card>

                                <div className="flex space-x-2">
                                  {editMode ? (
                                    <>
                                      <Button onClick={handleSave}>Сохранить</Button>
                                      <Button variant="ghost" onClick={() => setEditMode(false)}>Отмена</Button>
                                    </>
                                  ) : (
                                    <Button onClick={() => setEditMode(true)}>Редактировать</Button>
                                  )}
                                </div>
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
