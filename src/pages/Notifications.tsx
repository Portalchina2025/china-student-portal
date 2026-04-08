import { useEffect,useState } from "react";
import { useNavigate,useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Bell, Building2, Car, Check, CheckCheck, FileText, GraduationCap, Plane } from "lucide-react";

import { supabase } from "@shared/api/supabase/client";
import { useToast } from "@shared/hooks/use-toast";
import { getErrorMessage } from '@shared/lib/error';
import { resolveNotificationLink } from "@shared/lib/homeworkLinks";
import { Badge } from "@shared/ui/badge";
import { Button } from "@shared/ui/button";
import { Card, CardContent } from "@shared/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@shared/ui/select";
import { useAuth } from "@entities/session";
import { useAdminViewMode } from "@features/admin-view";

interface Notification {
  id: string;
  title: string;
  message: string;
  entity_type?: string | null;
  entity_id?: string | null;
  link?: string | null;
  read: boolean;
  created_at: string;
}

export default function Notifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { studentId } = useParams();
  const effectiveUserId = studentId || user?.id;
  const adminViewMode = useAdminViewMode();

  useEffect(() => {
    if (effectiveUserId) {
      fetchNotifications();
    }
  }, [effectiveUserId]);

  const fetchNotifications = async () => {
    if (!effectiveUserId) return;

    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", effectiveUserId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setNotifications(data || []);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error)});
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    if (!notification.read) {
      await markAsRead(notification.id);
    }
    if (notification.link) {
      navigate(resolveNotificationLink(notification.link, adminViewMode?.studentId));
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("id", notificationId);

      if (error) throw error;

      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
      );
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error)});
    }
  };

  const markAllAsRead = async () => {
    if (!effectiveUserId) return;

    try {
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("user_id", effectiveUserId)
        .eq("read", false);

      if (error) throw error;

      await fetchNotifications();
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast({ title: "Все уведомления прочитаны" });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error)});
    }
  };

  const getEntityIcon = (entity_type?: string | null) => {
    switch (entity_type) {
      case "application":
        return <FileText className="h-5 w-5 text-accent" />;
      case "visa":
        return <Plane className="h-5 w-5 text-accent" />;
      case "dormitory":
        return <Building2 className="h-5 w-5 text-accent" />;
      case "transfer":
        return <Car className="h-5 w-5 text-accent" />;
      case "admission":
        return <GraduationCap className="h-5 w-5 text-accent" />;
      case "document":
        return <FileText className="h-5 w-5 text-accent" />;
      default:
        return <Bell className="h-5 w-5 text-accent" />;
    }
  };

  const getEntityLabel = (entity_type?: string | null) => {
    switch (entity_type) {
      case "application":
        return "Заявка";
      case "visa":
        return "Виза";
      case "dormitory":
        return "Общежитие";
      case "transfer":
        return "Трансфер";
      case "admission":
        return "Поступление";
      case "document":
        return "Документ";
      default:
        return "Уведомление";
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    if (filter === "unread") return !n.read;
    if (filter === "read") return n.read;
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Bell className="h-8 w-8" />
              Уведомления
              {unreadCount > 0 && (
                <Badge variant="destructive">{unreadCount}</Badge>
              )}
            </h1>
            <p className="text-muted-foreground mt-1">Важные обновления</p>
          </div>
          <div className="flex gap-2">
            <Select value={filter} onValueChange={(v) => setFilter(v as any)}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все</SelectItem>
                <SelectItem value="unread">Непрочитанные</SelectItem>
                <SelectItem value="read">Прочитанные</SelectItem>
              </SelectContent>
            </Select>
            {unreadCount > 0 && (
              <Button onClick={markAllAsRead} variant="outline">
                <CheckCheck className="h-4 w-4 mr-2" />
                Все прочитаны
              </Button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Загрузка...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Bell className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">Уведомлений нет</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredNotifications.map((notification) => (
              <Card
                key={notification.id}
                className={`transition-colors cursor-pointer hover:shadow-md ${
                  !notification.read ? "border-l-4 border-l-accent bg-accent/5" : ""
                }`}
                onClick={() => handleNotificationClick(notification)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                          !notification.read ? "bg-accent/10" : "bg-muted"
                        }`}
                      >
                        {getEntityIcon(notification.entity_type ?? undefined)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-semibold">{notification.title}</h3>
                          <Badge variant="secondary">
                            {getEntityLabel(notification.entity_type ?? undefined)}
                          </Badge>
                          {!notification.read && (
                            <Badge variant="destructive" className="text-xs">Новое</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{notification.message}</p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {new Date(notification.created_at).toLocaleString("ru-RU")}
                        </p>
                      </div>
                    </div>
                    {!notification.read && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          markAsRead(notification.id);
                        }}
                      >
                        <Check className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    
  );
}
