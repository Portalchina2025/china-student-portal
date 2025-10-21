import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
  XCircle,
  ArrowRight
} from "lucide-react";
import AdminLayout from "@/components/AdminLayout";
import { getApplicationStatusInfo, APPLICATION_STATUS_MAP } from "@/lib/applicationStatus";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import ApplicationEditDialog from "@/components/admin/ApplicationEditDialog";

type Application = Tables<"applications"> & {
  profile?: {
    first_name: string;
    last_name: string;
    middle_name: string | null;
  } | null;
  university?: {
    name_en: string;
  } | null;
};

type Student = Tables<"profiles"> & {
  _count?: {
    applications: number;
  };
};

export default function AdminDashboard() {
  const navigate = useNavigate();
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
  const [recentApplications, setRecentApplications] = useState<Application[]>([]);
  const [recentStudents, setRecentStudents] = useState<Student[]>([]);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    fetchStatistics();
    fetchRecentApplications();
    fetchRecentStudents();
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

  const fetchRecentApplications = async () => {
    const { data } = await supabase
      .from('applications')
      .select(`
        *,
        profile:profiles!applications_student_id_fkey (
          first_name,
          last_name,
          middle_name
        ),
        university:universities (
          name_en
        )
      `)
      .order('created_at', { ascending: false })
      .limit(5);

    if (data) {
      setRecentApplications(data as Application[]);
    }
  };

  const fetchRecentStudents = async () => {
    // Get current admin ID
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // First, try to get students this admin has worked with
    const { data: activityData } = await supabase
      .from('admin_student_activity')
      .select(`
        student_id,
        created_at,
        student:profiles!admin_student_activity_student_fkey(*)
      `)
      .eq('admin_id', user.id)
      .order('created_at', { ascending: false })
      .limit(5);

    if (activityData && activityData.length > 0) {
      // Extract unique students from activity
      const uniqueStudents = activityData
        .map(item => item.student)
        .filter((student, index, self) =>
          student && index === self.findIndex(s => s && s.id === student.id)
        );

      setRecentStudents(uniqueStudents as Student[]);
    } else {
      // Fallback: get latest created students
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'student')
        .order('created_at', { ascending: false })
        .limit(5);

      if (data) {
        setRecentStudents(data);
      }
    }
  };

  const handleApplicationClick = (app: Application) => {
    setSelectedApplication(app);
    setIsDialogOpen(true);
  };

  const handleStudentClick = (studentId: string) => {
    navigate(`/admin/students/${studentId}`);
  };

  const handleDialogClose = () => {
    setIsDialogOpen(false);
    setSelectedApplication(null);
  };

  const handleApplicationUpdate = () => {
    fetchRecentApplications();
    fetchStatistics();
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
                  </div>
                  <stat.icon className={`h-8 w-8 ${stat.color}`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          {/* Recent Students */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Users className="h-5 w-5" />
                <span>Последние студенты</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentStudents.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">Студентов пока нет</p>
                ) : (
                  <>
                    {recentStudents.map((student) => {
                      const studentName = `${student.last_name} ${student.first_name}${student.middle_name ? ' ' + student.middle_name : ''}`;
                      const date = new Date(student.created_at).toLocaleDateString('ru-RU');

                      return (
                        <div
                          key={student.id}
                          className="flex items-center justify-between p-3 rounded-lg border cursor-pointer hover:shadow-md transition-all duration-200 hover:border-primary/20"
                          onClick={() => handleStudentClick(student.id)}
                        >
                          <div className="flex-1">
                            <p className="font-medium">{studentName}</p>
                            <p className="text-sm text-muted-foreground">{student.email}</p>
                            <p className="text-xs text-muted-foreground">{date}</p>
                          </div>
                        </div>
                      );
                    })}
                    <Button
                      variant="outline"
                      className="w-full justify-center"
                      onClick={() => navigate('/admin/students')}
                    >
                      Посмотреть всех
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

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
                {recentApplications.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">Заявок пока нет</p>
                ) : (
                  <>
                    {recentApplications.map((app) => {
                      const studentName = app.profile
                        ? `${app.profile.last_name} ${app.profile.first_name}${app.profile.middle_name ? ' ' + app.profile.middle_name : ''}`
                        : 'Неизвестный студент';
                      const universityName = app.university?.name_en || 'Университет не указан';
                      const date = new Date(app.created_at).toLocaleDateString('ru-RU');

                      return (
                        <div
                          key={app.id}
                          className="flex items-center justify-between p-3 rounded-lg border cursor-pointer hover:shadow-md transition-all duration-200 hover:border-primary/20"
                          onClick={() => handleApplicationClick(app)}
                        >
                          <div className="flex-1">
                            <p className="font-medium">{studentName}</p>
                            <p className="text-sm text-muted-foreground">{universityName}</p>
                            <p className="text-xs text-muted-foreground">{date}</p>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant={getApplicationStatusInfo(app.status).variant}>
                              {getApplicationStatusInfo(app.status).label}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                    <Button
                      variant="outline"
                      className="w-full justify-center"
                      onClick={() => navigate('/admin/applications')}
                    >
                      Посмотреть все
                      <ArrowRight className="h-4 w-4 ml-2" />
                    </Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Application Edit Dialog */}
        {selectedApplication && (
          <ApplicationEditDialog
            application={selectedApplication}
            open={isDialogOpen}
            onClose={handleDialogClose}
            onSuccess={handleApplicationUpdate}
          />
        )}
      </div>
    </AdminLayout>
  );
}