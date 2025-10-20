import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  User,
  FileText,
  Bell,
  Home,
  Shield,
  Car,
  FolderOpen,
  CreditCard,
  Users,
  Menu,
  X,
  LogOut
} from "lucide-react";

interface LayoutProps {
  children: React.ReactNode;
  adminViewMode?: {
    studentName: string;
    onBackToAdmin: () => void;
  };
}

const getNavigationItems = (isAdminView: boolean, studentId?: string) => {
  if (isAdminView && studentId) {
    // Для админского просмотра - переупорядоченные разделы (без профиля и уведомлений)
    return [
      { id: 'applications', label: 'Заявки', icon: FileText, href: `/admin/students/${studentId}` },
      { id: 'dormitory', label: 'Общежитие', icon: Home, href: `/admin/students/${studentId}/dormitory` },
      { id: 'files', label: 'Полезные файлы', icon: FolderOpen, href: `/admin/students/${studentId}/files` },
      { id: 'separator', label: '', icon: null, href: '', separator: true },
      { id: 'visa', label: 'Виза', icon: Shield, href: `/admin/students/${studentId}/visa`, isAdditional: true },
      { id: 'transfer', label: 'Трансфер', icon: Car, href: `/admin/students/${studentId}/transfer`, isAdditional: true },
      { id: 'exchange', label: 'Обмен валют', icon: CreditCard, href: `/admin/students/${studentId}/exchange`, isAdditional: true },
      { id: 'partner', label: 'Приведи друга', icon: Users, href: `/admin/students/${studentId}/partner`, isAdditional: true },
    ];
  }

  // Для обычного студента - переупорядоченные разделы (без профиля и уведомлений)
  return [
    { id: 'applications', label: 'Заявки', icon: FileText, href: '/' },
    { id: 'dormitory', label: 'Общежитие', icon: Home, href: '/dormitory' },
    { id: 'files', label: 'Полезные файлы', icon: FolderOpen, href: '/files' },
    { id: 'separator', label: '', icon: null, href: '', separator: true },
    { id: 'visa', label: 'Виза', icon: Shield, href: '/visa', isAdditional: true },
    { id: 'transfer', label: 'Трансфер', icon: Car, href: '/transfer', isAdditional: true },
    { id: 'exchange', label: 'Обмен валют', icon: CreditCard, href: '/exchange', isAdditional: true },
    { id: 'partner', label: 'Приведи друга', icon: Users, href: '/partner', isAdditional: true },
  ];
};

export default function Layout({ children, adminViewMode }: LayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const { user, loading, signOut, isAdmin } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Определяем режим админа по URL (независимо от пропса adminViewMode)
  const isAdminViewingStudent = location.pathname.startsWith('/admin/students/') &&
                                 location.pathname.split('/').length > 3;
  const studentIdFromUrl = isAdminViewingStudent ? location.pathname.split('/')[3] : undefined;

  // Извлекаем studentId из URL или из adminViewMode
  const studentId = studentIdFromUrl || (adminViewMode ? location.pathname.split('/')[3] : undefined);

  // Получаем кэшированные данные студента если есть
  const cachedStudentData = studentIdFromUrl
    ? queryClient.getQueryData<{first_name: string; last_name: string; middle_name?: string}>(['student-profile-admin-view', studentIdFromUrl])
    : null;

  // Загружаем профиль просматриваемого студента (для админа)
  const { data: studentProfile } = useQuery({
    queryKey: ['student-profile-admin-view', studentIdFromUrl],
    queryFn: async () => {
      if (!studentIdFromUrl) return null;
      const { data } = await supabase
        .from('profiles')
        .select('first_name, last_name, middle_name, dormitory_enabled, transfer_enabled')
        .eq('id', studentIdFromUrl)
        .single();
      return data;
    },
    enabled: isAdminViewingStudent && !!studentIdFromUrl,
    initialData: cachedStudentData,
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60,
    refetchOnMount: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  // Загружаем профиль текущего студента (для обычного студента)
  const { data: profile } = useQuery({
    queryKey: ['student-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('profiles')
        .select('first_name, last_name, dormitory_enabled, transfer_enabled')
        .eq('id', user.id)
        .single();
      return data;
    },
    enabled: !!user?.id && !isAdminViewingStudent,
  });

  // Определяем текущий профиль в зависимости от режима
  const currentProfile = isAdminViewingStudent ? studentProfile : profile;

  // Получаем все пункты меню и фильтруем их по доступным услугам
  const allNavigationItems = getNavigationItems(isAdminViewingStudent, studentId);
  const navigationItems = allNavigationItems.filter(item => {
    // Показываем все кроме Общежитие и Трансфер, если услуги отключены
    if (item.id === 'dormitory' && currentProfile && !currentProfile.dormitory_enabled) {
      return false;
    }
    if (item.id === 'transfer' && currentProfile && !currentProfile.transfer_enabled) {
      return false;
    }
    return true;
  });

  // Получаем имя студента для кнопки профиля (одинаково для студента и админа)
  const studentName = isAdminViewingStudent
    ? (studentProfile
        ? [studentProfile.first_name, studentProfile.last_name].filter(Boolean).join(' ') || 'Студент'
        : (cachedStudentData
            ? [cachedStudentData.first_name, cachedStudentData.last_name].filter(Boolean).join(' ') || 'Студент'
            : 'Загрузка...'))
    : (profile?.first_name && profile?.last_name
        ? `${profile.first_name} ${profile.last_name}`
        : profile?.first_name || user?.email?.split('@')[0] || 'Студент');

  // Полное ФИО для административного баннера
  const studentFullName = isAdminViewingStudent
    ? (studentProfile
        ? [studentProfile.last_name, studentProfile.first_name, studentProfile.middle_name].filter(Boolean).join(' ') || 'Студент'
        : (cachedStudentData
            ? [cachedStudentData.last_name, cachedStudentData.first_name, cachedStudentData.middle_name].filter(Boolean).join(' ') || 'Студент'
            : 'Загрузка...'))
    : studentName;

  useEffect(() => {
    if (!loading && !user) {
      navigate('/login');
    }
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary flex flex-col">
      {/* Admin View Banner - показывается сразу при определении режима админа по URL */}
      {isAdminViewingStudent && (
        <div className="bg-accent/20 border-b border-accent/30 py-3 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-accent" />
              <span className="text-sm font-medium">
                Вы просматриваете личный кабинет студента: <span className="font-bold">{studentFullName}</span>
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate('/admin/students')}
              className="border-accent/50 hover:bg-accent/10"
            >
              Вернуться в админку
            </Button>
          </div>
        </div>
      )}
      
      {/* Header */}
      <header className="bg-card border-b border-border shadow-md">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="md:hidden"
            >
              {isSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              China Student Portal
            </h1>
          </div>
          <div className="flex items-center space-x-2">
            {/* Notifications */}
            <Link to={adminViewMode && studentId ? `/admin/students/${studentId}/notifications` : "/notifications"}>
              <Button
                variant="ghost"
                size="sm"
                title="Уведомления"
                className={cn(
                  (location.pathname === '/notifications' || location.pathname.endsWith('/notifications')) && "bg-accent text-accent-foreground hover:bg-accent/90"
                )}
              >
                <Bell className="h-4 w-4" />
              </Button>
            </Link>

            {/* Profile */}
            <Link to={adminViewMode && studentId ? `/admin/students/${studentId}/profile` : "/profile"}>
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  (location.pathname === '/profile' || location.pathname.endsWith('/profile')) && "bg-accent text-accent-foreground hover:bg-accent/90 border-accent"
                )}
              >
                <User className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">{studentName}</span>
              </Button>
            </Link>

            <Button variant="ghost" size="sm" title="Выйти" onClick={signOut}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar */}
        <aside className={cn(
          "fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border shadow-lg transform transition-transform duration-200 ease-in-out md:relative md:translate-x-0",
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}>
          <div className="p-4 pt-16 md:pt-4">
            <nav className="space-y-2">
              {navigationItems.map((item, index) => {
                // Пропускаем separator
                if (item.separator) {
                  return (
                    <div key={item.id} className="my-3 px-3">
                      <div className="border-t border-border" />
                    </div>
                  );
                }

                // Проверяем нужен ли заголовок "Дополнительно"
                const showGroupLabel = item.isAdditional &&
                  (index === 0 || !navigationItems[index - 1]?.isAdditional);

                const Icon = item.icon;
                // Подсветка активного пункта
                const isActive = location.pathname === item.href ||
                  location.pathname.endsWith(`/${item.id}`) ||
                  (location.pathname === '/' && item.id === 'applications') ||
                  (location.pathname.includes(`/students/`) && location.pathname.endsWith(`/${item.id}`)) ||
                  // Если путь /admin/students/:id без конкретной страницы - подсветить Заявки
                  (location.pathname.match(/\/admin\/students\/[^/]+$/) && item.id === 'applications');

                return (
                  <div key={item.id}>
                    {showGroupLabel && (
                      <div className="px-3 py-2 mt-2">
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Дополнительно</p>
                      </div>
                    )}
                    <Link
                      to={item.href}
                      className={cn(
                        "flex items-center space-x-3 px-3 py-2 rounded-lg transition-all duration-200",
                        isActive
                          ? "bg-accent text-accent-foreground shadow-sm hover:bg-accent/90"
                          : "text-muted-foreground hover:bg-accent/10 hover:text-foreground"
                      )}
                      onClick={() => setIsSidebarOpen(false)}
                    >
                      <Icon className="h-5 w-5" />
                      <span className="font-medium">{item.label}</span>
                    </Link>
                  </div>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Overlay for mobile */}
        {isSidebarOpen && (
          <div 
            className="fixed inset-0 z-40 bg-black/20 md:hidden" 
            onClick={() => setIsSidebarOpen(false)}
          />
        )}

        {/* Main content */}
        <main className="flex-1 p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}