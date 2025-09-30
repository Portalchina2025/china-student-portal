import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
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
  currentPage?: string;
  adminViewMode?: {
    studentName: string;
    onBackToAdmin: () => void;
  };
}

const getNavigationItems = (isAdminView: boolean, studentId?: string) => {
  if (isAdminView && studentId) {
    // Для админского просмотра - все разделы студента
    return [
      { id: 'profile', label: 'Профиль', icon: User, href: `/admin/students/${studentId}/profile` },
      { id: 'applications', label: 'Заявки', icon: FileText, href: `/admin/students/${studentId}/applications` },
      { id: 'notifications', label: 'Уведомления', icon: Bell, href: `/admin/students/${studentId}/notifications` },
      { id: 'visa', label: 'Виза', icon: Shield, href: `/admin/students/${studentId}/visa` },
      { id: 'files', label: 'Полезные файлы', icon: FolderOpen, href: `/admin/students/${studentId}/files` },
      { id: 'exchange', label: 'Обмен валют', icon: CreditCard, href: `/admin/students/${studentId}/exchange` },
      { id: 'dormitory', label: 'Общежитие', icon: Home, href: `/admin/students/${studentId}/dormitory` },
      { id: 'transfer', label: 'Трансфер', icon: Car, href: `/admin/students/${studentId}/transfer` },
      { id: 'partner', label: 'Стать партнером', icon: Users, href: `/admin/students/${studentId}/partner` },
    ];
  }
  
  // Для обычного студента - все разделы
  return [
    { id: 'profile', label: 'Профиль', icon: User, href: '/profile' },
    { id: 'applications', label: 'Заявки', icon: FileText, href: '/applications' },
    { id: 'notifications', label: 'Уведомления', icon: Bell, href: '/notifications' },
    { id: 'visa', label: 'Виза', icon: Shield, href: '/visa' },
    { id: 'files', label: 'Полезные файлы', icon: FolderOpen, href: '/files' },
    { id: 'exchange', label: 'Обмен валют', icon: CreditCard, href: '/exchange' },
    { id: 'dormitory', label: 'Общежитие', icon: Home, href: '/dormitory' },
    { id: 'transfer', label: 'Трансфер', icon: Car, href: '/transfer' },
    { id: 'partner', label: 'Стать партнером', icon: Users, href: '/partner' },
  ];
};

export default function Layout({ children, currentPage = 'profile', adminViewMode }: LayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();
  
  // Извлекаем studentId если в режиме админа
  const studentId = adminViewMode ? location.pathname.split('/')[3] : undefined;
  const navigationItems = getNavigationItems(!!adminViewMode, studentId);

  useEffect(() => {
    if (!loading && !user) {
      navigate('/login');
    }
  }, [user, loading, navigate]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary flex flex-col">
      {/* Admin View Banner */}
      {adminViewMode && (
        <div className="bg-accent/20 border-b border-accent/30 py-3 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-accent" />
              <span className="text-sm font-medium">
                Вы просматриваете личный кабинет студента: <span className="font-bold">{adminViewMode.studentName}</span>
              </span>
            </div>
            <Button 
              variant="outline" 
              size="sm"
              onClick={adminViewMode.onBackToAdmin}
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
            <Button variant="outline" size="sm">
              <User className="h-4 w-4 mr-2" />
              {user?.email}
            </Button>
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
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.href;
                return (
                  <Link
                    key={item.id}
                    to={item.href}
                    className={cn(
                      "flex items-center space-x-3 px-3 py-2 rounded-lg transition-all duration-200 hover:bg-secondary/50",
                      isActive 
                        ? "bg-accent text-accent-foreground shadow-sm" 
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    onClick={() => setIsSidebarOpen(false)}
                  >
                    <Icon className="h-5 w-5" />
                    <span className="font-medium">{item.label}</span>
                  </Link>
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