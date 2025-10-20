import { useState, useEffect } from "react";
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
  Edit,
  University,
  Download,
  XCircle
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { getApplicationStatusInfo, APPLICATION_STATUS_MAP } from "@/lib/applicationStatus";
import { supabase } from "@/integrations/supabase/client";

export default function AdminDashboard() {
  const [stats, setStats] = useState([
    {
      title: "На рассмотрении",
      value: "0",
      status: "pending" as const,
      icon: APPLICATION_STATUS_MAP.pending.icon,
      color: "text-blue-600"
    },
    {
      title: "Предварительное зачисление",
      value: "0",
      status: "preliminary_admission" as const,
      icon: APPLICATION_STATUS_MAP.preliminary_admission.icon,
      color: "text-green-600"
    },
    {
      title: "Приглашение получено",
      value: "0",
      status: "invitation_received" as const,
      icon: APPLICATION_STATUS_MAP.invitation_received.icon,
      color: "text-green-600"
    },
    {
      title: "Заявка отклонена",
      value: "0",
      status: "rejected" as const,
      icon: APPLICATION_STATUS_MAP.rejected.icon,
      color: "text-red-600"
    }
  ]);

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    const { data: applications } = await supabase
      .from('applications')
      .select('status');

    if (applications) {
      const statusCounts = applications.reduce((acc, app) => {
        acc[app.status] = (acc[app.status] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      setStats(prev => prev.map(stat => ({
        ...stat,
        value: String(statusCounts[stat.status] || 0)
      })));
    }
  };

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
                      <Badge variant={getApplicationStatusInfo(app.status).variant}>
                        {getApplicationStatusInfo(app.status).label}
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