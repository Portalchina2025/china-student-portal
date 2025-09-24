import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  Plus,
  Edit,
  Eye,
  Mail,
  Phone,
  MapPin,
  Calendar
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";

export default function AdminStudents() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);

  const students = [
    {
      id: 1,
      fullName: "Иван Петров",
      email: "ivan.petrov@example.com",
      phone: "+7 (999) 123-45-67",
      city: "Москва",
      birthDate: "15.03.2005",
      status: "active",
      progress: 65,
      comment: "Студент заинтересован в изучении международной экономики."
    },
    {
      id: 2,
      fullName: "Анна Смирнова",
      email: "anna.smirnova@example.com",
      phone: "+7 (999) 234-56-78",
      city: "Санкт-Петербург",
      birthDate: "22.07.2004",
      status: "pending",
      progress: 35,
      comment: "Отличные оценки по китайскому языку. Готовится к HSK 5."
    },
    {
      id: 3,
      fullName: "Дмитрий Козлов",
      email: "dmitry.kozlov@example.com",
      phone: "+7 (999) 345-67-89",
      city: "Новосибирск",
      birthDate: "10.11.2005",
      status: "completed",
      progress: 100,
      comment: "Успешно поступил в Пекинский университет."
    }
  ];

  const getStatusBadge = (status: string) => {
    const variants = {
      active: { variant: "default" as const, label: "Активный" },
      pending: { variant: "secondary" as const, label: "Ожидает" },
      completed: { variant: "outline" as const, label: "Завершено" }
    };
    return variants[status as keyof typeof variants] || variants.pending;
  };

  const filteredStudents = students.filter(student =>
    student.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    student.city.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <AdminLayout currentPage="students">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Студенты</h1>
            <p className="text-muted-foreground">Управление профилями абитуриентов</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Добавить студента
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Новый студент</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="newName">ФИО</Label>
                  <Input id="newName" placeholder="Введите полное имя" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newEmail">Email</Label>
                  <Input id="newEmail" type="email" placeholder="email@example.com" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newPhone">Телефон</Label>
                  <Input id="newPhone" placeholder="+7 (999) 123-45-67" />
                </div>
                <Button className="w-full">Создать профиль</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Список студентов</CardTitle>
              <div className="flex items-center space-x-2">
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
                {filteredStudents.map((student) => (
                  <TableRow key={student.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{student.fullName}</p>
                        <p className="text-sm text-muted-foreground">{student.birthDate}</p>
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
                      <div className="flex space-x-2">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button size="sm" variant="ghost" onClick={() => setSelectedStudent(student)}>
                              <Eye className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Профиль: {selectedStudent?.fullName}</DialogTitle>
                            </DialogHeader>
                            {selectedStudent && (
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <Label>ФИО</Label>
                                    <Input value={selectedStudent.fullName} readOnly={!editMode} />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Email</Label>
                                    <Input value={selectedStudent.email} readOnly={!editMode} />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Телефон</Label>
                                    <Input value={selectedStudent.phone} readOnly={!editMode} />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Город</Label>
                                    <Input value={selectedStudent.city} readOnly={!editMode} />
                                  </div>
                                </div>
                                <div className="space-y-2">
                                  <Label>Комментарий менеджера</Label>
                                  <Textarea 
                                    value={selectedStudent.comment} 
                                    readOnly={!editMode}
                                    className="min-h-[100px]"
                                  />
                                </div>
                                <div className="flex space-x-2">
                                  <Button 
                                    variant={editMode ? "default" : "outline"}
                                    onClick={() => setEditMode(!editMode)}
                                  >
                                    {editMode ? "Сохранить" : "Редактировать"}
                                  </Button>
                                  {editMode && (
                                    <Button variant="ghost" onClick={() => setEditMode(false)}>
                                      Отмена
                                    </Button>
                                  )}
                                </div>
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>
                        <Button size="sm" variant="ghost">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}