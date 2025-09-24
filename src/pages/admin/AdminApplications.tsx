import { useState } from "react";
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
  University
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";

export default function AdminApplications() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedApplication, setSelectedApplication] = useState<any>(null);

  const applications = [
    {
      id: 1,
      student: "Иван Петров",
      university: "Пекинский университет",
      program: "Международная экономика",
      status: "pending",
      priority: "high",
      submitted: "2024-12-20",
      deadline: "2024-12-25",
      documents: ["Паспорт", "Аттестат", "Мотивационное письмо"],
      progress: 75
    },
    {
      id: 2,
      student: "Анна Смирнова",
      university: "Шанхайский университет",
      program: "Компьютерные науки",
      status: "approved",
      priority: "medium",
      submitted: "2024-12-18",
      deadline: "2024-12-30",
      documents: ["Паспорт", "Аттестат", "HSK сертификат"],
      progress: 100
    },
    {
      id: 3,
      student: "Дмитрий Козлов",
      university: "Университет Цинхуа",
      program: "Инженерное дело",
      status: "review",
      priority: "low",
      submitted: "2024-12-15",
      deadline: "2025-01-10",
      documents: ["Паспорт", "Аттестат"],
      progress: 40
    }
  ];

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

  const filteredApplications = applications.filter(app => {
    const matchesSearch = app.student.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         app.university.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         app.program.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <AdminLayout currentPage="applications">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Заявки</h1>
            <p className="text-muted-foreground">Управление заявками на поступление</p>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-4">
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
            </div>
          </CardContent>
        </Card>

        {/* Applications Table */}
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
                  <TableHead>Дедлайн</TableHead>
                  <TableHead>Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredApplications.map((app) => {
                  const statusInfo = getStatusBadge(app.status);
                  return (
                    <TableRow key={app.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{app.student}</p>
                          <p className="text-sm text-muted-foreground">ID: {app.id}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="flex items-center">
                            <University className="h-4 w-4 mr-2 text-muted-foreground" />
                            <p className="font-medium">{app.university}</p>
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
                        <p className="text-sm">{app.deadline}</p>
                      </TableCell>
                      <TableCell>
                        <div className="flex space-x-2">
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
                            <DialogContent className="max-w-4xl">
                              <DialogHeader>
                                <DialogTitle>
                                  Заявка: {selectedApplication?.student} → {selectedApplication?.university}
                                </DialogTitle>
                              </DialogHeader>
                              {selectedApplication && (
                                <div className="space-y-6">
                                  <div className="grid grid-cols-2 gap-6">
                                    <Card>
                                      <CardHeader className="pb-3">
                                        <CardTitle className="text-base">Информация о заявке</CardTitle>
                                      </CardHeader>
                                      <CardContent className="space-y-3">
                                        <div>
                                          <Label className="text-sm font-medium">Университет</Label>
                                          <p className="text-sm">{selectedApplication.university}</p>
                                        </div>
                                        <div>
                                          <Label className="text-sm font-medium">Программа</Label>
                                          <p className="text-sm">{selectedApplication.program}</p>
                                        </div>
                                        <div>
                                          <Label className="text-sm font-medium">Дата подачи</Label>
                                          <p className="text-sm">{selectedApplication.submitted}</p>
                                        </div>
                                        <div>
                                          <Label className="text-sm font-medium">Дедлайн</Label>
                                          <p className="text-sm">{selectedApplication.deadline}</p>
                                        </div>
                                      </CardContent>
                                    </Card>

                                    <Card>
                                      <CardHeader className="pb-3">
                                        <CardTitle className="text-base">Документы</CardTitle>
                                      </CardHeader>
                                      <CardContent>
                                        <div className="space-y-2">
                                          {selectedApplication.documents.map((doc: string, index: number) => (
                                            <div key={index} className="flex items-center justify-between p-2 rounded border">
                                              <span className="text-sm">{doc}</span>
                                              <Badge variant="outline" className="text-xs">
                                                <CheckCircle className="h-3 w-3 mr-1" />
                                                Загружен
                                              </Badge>
                                            </div>
                                          ))}
                                        </div>
                                      </CardContent>
                                    </Card>
                                  </div>

                                  <Card>
                                    <CardHeader className="pb-3">
                                      <CardTitle className="text-base">Управление статусом</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                      <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                          <Label>Изменить статус</Label>
                                          <Select defaultValue={selectedApplication.status}>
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
                                          <Select defaultValue={selectedApplication.priority}>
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
                                        />
                                      </div>
                                      <div className="flex space-x-2">
                                        <Button>Сохранить изменения</Button>
                                        <Button variant="outline">Отправить уведомление студенту</Button>
                                      </div>
                                    </CardContent>
                                  </Card>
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
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}