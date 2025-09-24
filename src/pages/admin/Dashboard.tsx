import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  FileText, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  TrendingUp,
  Eye,
  Edit
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";

export default function AdminDashboard() {
  const stats = [
    {
      title: "Всего студентов",
      value: "156",
      change: "+12",
      icon: Users,
      color: "text-blue-600"
    },
    {
      title: "Активные заявки",
      value: "43",
      change: "+5",
      icon: FileText,
      color: "text-orange-600"
    },
    {
      title: "На рассмотрении",
      value: "28",
      change: "-3",
      icon: Clock,
      color: "text-yellow-600"
    },
    {
      title: "Принятые",
      value: "85",
      change: "+8",
      icon: CheckCircle,
      color: "text-green-600"
    }
  ];

  const recentApplications = [
    {
      id: 1,
      student: "Анна Смирнова",
      university: "Пекинский университет",
      status: "pending",
      date: "2024-12-20"
    },
    {
      id: 2,
      student: "Дмитрий Козлов",
      university: "Шанхайский университет",
      status: "approved",
      date: "2024-12-19"
    },
    {
      id: 3,
      student: "Елена Васильева",
      status: "review",
      university: "Университет Цинхуа",
      date: "2024-12-18"
    }
  ];

  const getStatusBadge = (status: string) => {
    const variants = {
      pending: { variant: "secondary" as const, label: "Ожидает" },
      approved: { variant: "default" as const, label: "Принято" },
      review: { variant: "outline" as const, label: "На проверке" }
    };
    return variants[status as keyof typeof variants] || variants.pending;
  };

  return (
    <AdminLayout currentPage="dashboard">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Панель управления</h1>
          <p className="text-muted-foreground">Обзор системы China Portal</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <Card key={index} className="relative overflow-hidden">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">
                      {stat.title}
                    </p>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-xs text-muted-foreground flex items-center mt-1">
                      <TrendingUp className="h-3 w-3 mr-1" />
                      {stat.change} за месяц
                    </p>
                  </div>
                  <stat.icon className={`h-8 w-8 ${stat.color}`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Applications */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="h-5 w-5" />
                <span>Последние заявки</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentApplications.map((app) => (
                  <div key={app.id} className="flex items-center justify-between p-3 rounded-lg border">
                    <div className="flex-1">
                      <p className="font-medium">{app.student}</p>
                      <p className="text-sm text-muted-foreground">{app.university}</p>
                      <p className="text-xs text-muted-foreground">{app.date}</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge {...getStatusBadge(app.status)}>
                        {getStatusBadge(app.status).label}
                      </Badge>
                      <div className="flex space-x-1">
                        <Button size="sm" variant="ghost">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost">
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Быстрые действия</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full justify-start" variant="outline">
                <Users className="h-4 w-4 mr-2" />
                Добавить нового студента
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <FileText className="h-4 w-4 mr-2" />
                Создать заявку
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <AlertCircle className="h-4 w-4 mr-2" />
                Отправить уведомление
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}