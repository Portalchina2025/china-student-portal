import { useEffect,useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Building2,
  Car,
  FileText,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Shield,
  UserPlus,
  Users,
  X} from "lucide-react";

import { supabase } from "@shared/api/supabase/client";
import { Button } from "@shared/ui/button";
import { useAuth } from "@entities/session";
import { NotificationBell } from "@features/notifications";

interface AdminLayoutProps {
  children: React.ReactNode;
  currentPage?: string;
}

export function AdminLayout({ children, currentPage = '' }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    const saved = localStorage.getItem('sidebar-collapsed');
    return saved === 'true';
  });
  const [adminName, setAdminName] = useState("");
  const navigate = useNavigate();
  const { user, isAdmin, loading, signOut } = useAuth();

  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', String(isCollapsed));
  }, [isCollapsed]);

  useEffect(() => {
    const fetchAdminProfile = async () => {
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('first_name, last_name')
        .eq('id', user.id)
        .single();

      if (profile) {
        setAdminName(`${profile.first_name} ${profile.last_name}`);
      }
    };

    fetchAdminProfile();
  }, [user]);

  const navigation: Array<{ name: string; href?: string; icon?: any; key?: string; divider?: boolean }> = [
    { name: "Панель управления", href: "/admin", icon: LayoutDashboard, key: "dashboard" },
    { divider: true, name: "divider-1" },
    { name: "Студенты", href: "/admin/students", icon: Users, key: "students" },
    { name: "Заявки", href: "/admin/applications", icon: FileText, key: "applications" },
    { name: "Университеты", href: "/admin/universities", icon: Settings, key: "universities" },
    { name: "Поступление", href: "/admin/admission", icon: GraduationCap, key: "admission" },
    { divider: true, name: "divider-2" },
    { name: "Виза", href: "/admin/visa", icon: FileText, key: "visa" },
    { name: "Общежитие", href: "/admin/dormitories", icon: Building2, key: "dormitories" },
    { name: "Трансфер", href: "/admin/transfers", icon: Car, key: "transfers" },
    { divider: true, name: "divider-3" },
    { name: "Полезные файлы", href: "/admin/files", icon: FileText, key: "files" },
    { name: "Обмен валюты", href: "/admin/currency", icon: Settings, key: "currency" },
    { name: "Рефералка", href: "/admin/referrals", icon: UserPlus, key: "referrals" },
    { divider: true, name: "divider-4" },
    { name: "Администраторы", href: "/admin/admins", icon: Shield, key: "admins" },
    { name: "История действий", href: "/admin/activity", icon: History, key: "activity" },
  ];

  const handleLogout = async () => {
    await signOut();
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 bg-card border-r transform transition-all duration-200 ease-in-out lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      } ${isCollapsed ? 'lg:w-16' : 'lg:w-72'} w-72`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className={`flex items-center h-16 border-b ${isCollapsed ? 'justify-center px-2' : 'justify-between px-4'}`}>
            {isCollapsed ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsCollapsed(false)}
                className="h-8 w-8 p-0"
                title="Развернуть меню"
              >
                <Menu className="h-4 w-4" />
              </Button>
            ) : (
              <>
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center flex-shrink-0">
                    <Shield className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <div>
                    <h1 className="font-semibold text-lg">China Student Portal</h1>
                    <p className="text-xs text-muted-foreground">Admin Panel</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {/* Collapse button - desktop */}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsCollapsed(true)}
                    className="hidden lg:flex h-8 w-8 p-0"
                    title="Свернуть меню"
                  >
                    <Menu className="h-4 w-4" />
                  </Button>
                  {/* Close button - mobile */}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="lg:hidden h-8 w-8 p-0"
                    onClick={() => setSidebarOpen(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </>
            )}
          </div>

          {/* Navigation */}
          <nav className={`flex-1 py-6 space-y-1 ${isCollapsed ? 'px-2' : 'px-4'}`}>
            {navigation.map((item) => {
              if (item.divider) {
                return (
                  <div key={item.name} className="my-3 border-t border-border" />
                );
              }

              const isActive = currentPage === item.key;
              return (
                <Link
                  key={item.name}
                  to={item.href!}
                  className={`flex items-center rounded-lg text-sm font-medium transition-colors ${
                    isCollapsed ? 'justify-center p-2' : 'space-x-3 px-3 py-2'
                  } ${
                    isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                  title={isCollapsed ? item.name : undefined}
                >
                  <item.icon className="h-4 w-4 flex-shrink-0" />
                  {!isCollapsed && <span>{item.name}</span>}
                </Link>
              );
            })}
          </nav>

        </div>
      </div>

      {/* Main content */}
      <div className={`transition-all duration-200 ${isCollapsed ? 'lg:pl-16' : 'lg:pl-72'}`}>
        {/* Top header */}
        <header className="h-16 bg-card border-b flex items-center px-6">
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-4 w-4" />
          </Button>

          <div className="flex items-center gap-3 ml-auto">
            <NotificationBell navigateTo="/admin/notifications" />
            <div className="flex items-center gap-2 px-3 py-1.5 bg-white border rounded-full">
              <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                <span className="text-xs font-medium text-primary-foreground">А</span>
              </div>
              <span className="text-sm font-medium">{adminName || user?.email}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="gap-2"
            >
              <LogOut className="h-4 w-4" />
              Выйти
            </Button>
          </div>
        </header>

        {/* Page content */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}