import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useParams } from "react-router-dom";
import { useAdminViewMode } from "@/hooks/useAdminViewMode";
import { Car, Plus, MapPin } from "lucide-react";
import { getTransferNotification, getEntityLink } from "@/utils/notificationTemplates";

// Status info for transfer requests
const getTransferStatusInfo = (status: string) => {
  switch (status) {
    case 'pending':
      return { label: 'На рассмотрении', variant: 'secondary' as const, emoji: '⏳' };
    case 'processing':
      return { label: 'В обработке', variant: 'default' as const, emoji: '🔄' };
    case 'approved':
      return { label: 'Одобрено', variant: 'default' as const, emoji: '✅' };
    case 'completed':
      return { label: 'Завершено', variant: 'default' as const, emoji: '🏁' };
    case 'rejected':
      return { label: 'Отклонено', variant: 'destructive' as const, emoji: '❌' };
    default:
      return { label: status, variant: 'secondary' as const, emoji: '❓' };
  }
};

// Progress calculation based on status
const getProgressByStatus = (status: string): number => {
  switch (status) {
    case 'pending': return 25;
    case 'processing': return 50;
    case 'approved': return 75;
    case 'completed': return 100;
    case 'rejected': return 0;
    default: return 0;
  }
};

export default function Transfer() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { studentId } = useParams();
  const effectiveUserId = studentId || user?.id;
  const adminViewMode = useAdminViewMode();
  const [requests, setRequests] = useState<any[]>([]);
  const [universityCity, setUniversityCity] = useState("");
  const [fromLocation, setFromLocation] = useState("");
  const [toLocation, setToLocation] = useState("");
  const [preferredDate, setPreferredDate] = useState("");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  useEffect(() => {
    fetchRequests();
  }, [effectiveUserId]);

  const fetchRequests = async () => {
    if (!effectiveUserId) return;

    const { data } = await supabase
      .from('transfer_requests')
      .select(`
        *,
        university:universities(name_en, city)
      `)
      .eq('student_id', effectiveUserId)
      .order('created_at', { ascending: false });

    if (data) {
      setRequests(data);
    }
  };

  const handleSubmit = async () => {
    if (!effectiveUserId) {
      toast({ title: "Ошибка", description: "Необходимо войти в систему", variant: "destructive" });
      return;
    }

    if (!universityCity) {
      toast({ title: "Ошибка", description: "Укажите город университета", variant: "destructive" });
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.from('transfer_requests').insert({
      student_id: effectiveUserId,
      university_city: universityCity,
      from_location: fromLocation,
      to_location: toLocation,
      preferred_date: preferredDate || null,
      comment
    }).select().single();

    setLoading(false);
    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      // Send notification about new transfer request
      const notification = getTransferNotification('pending');
      const link = getEntityLink("transfer");

      try {
        await supabase.functions.invoke("send-notification", {
          body: {
            user_id: effectiveUserId,
            entity_type: "transfer",
            entity_id: data.id,
            title: notification.title,
            message: notification.message,
            link: link,
          },
        });
      } catch (notificationError) {
        console.error("Failed to send notification:", notificationError);
        // Don't block the creation if notification fails
      }

      toast({ title: "Успешно", description: "Заявка на трансфер отправлена" });
      setUniversityCity("");
      setFromLocation("");
      setToLocation("");
      setPreferredDate("");
      setComment("");
      setShowCreateDialog(false);
      fetchRequests();
    }
  };


  return (
    <Layout adminViewMode={adminViewMode || undefined}>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <Car className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Трансфер</h1>
              <p className="text-sm text-muted-foreground">Ваши заявки на трансфер</p>
            </div>
          </div>

          {requests.length > 0 && (
            <Button className="bg-primary hover:bg-primary/90 text-white" onClick={() => setShowCreateDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Создать заявку
            </Button>
          )}
        </div>

        {/* Dialog для создания заявки */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Новая заявка на трансфер</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Город университета *</Label>
                  <Input
                    placeholder="Например: Харбин, Пекин"
                    value={universityCity}
                    onChange={(e) => setUniversityCity(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Откуда</Label>
                    <Input
                      placeholder="Место отправления"
                      value={fromLocation}
                      onChange={(e) => setFromLocation(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Куда</Label>
                    <Input
                      placeholder="Место назначения"
                      value={toLocation}
                      onChange={(e) => setToLocation(e.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Дата трансфера</Label>
                  <Input
                    type="date"
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Комментарий</Label>
                  <Textarea
                    placeholder="Дополнительные пожелания или информация"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    rows={4}
                  />
                </div>
                <Button className="w-full bg-primary hover:bg-primary/90 text-white" onClick={handleSubmit} disabled={loading}>
                  {loading ? "Отправка..." : "Отправить заявку"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

        {/* Список заявок */}
        {requests.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <p className="text-muted-foreground mb-4">У вас пока нет заявок на трансфер</p>
              <Button className="bg-primary hover:bg-primary/90 text-white" onClick={() => setShowCreateDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Создать заявку
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {requests.map((req) => {
              const statusInfo = getTransferStatusInfo(req.status);
              return (
                <Card key={req.id}>
                  <CardContent className="p-4">
                    <div className="space-y-3">
                      {/* Город и статус в одной линии */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                            <Car className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <h3 className="font-medium text-sm">{req.university_city || 'Город не указан'}</h3>
                            <p className="text-xs text-muted-foreground">
                              Заявка от {new Date(req.created_at).toLocaleDateString('ru-RU')}
                            </p>
                          </div>
                        </div>

                        {/* Статус справа */}
                        <div className="flex flex-col gap-1 min-w-[200px]">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-medium">{statusInfo.label}</span>
                            <span className="text-xs font-medium text-muted-foreground">{getProgressByStatus(req.status)}%</span>
                          </div>
                          <div className="w-full bg-secondary rounded-full h-1.5">
                            <div
                              className="bg-accent h-1.5 rounded-full transition-all duration-300"
                              style={{ width: `${getProgressByStatus(req.status)}%` }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Маршрут */}
                      {(req.from_location || req.to_location) && (
                        <div className="flex items-center gap-2 text-sm">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span className="text-muted-foreground">Маршрут:</span>
                          <span className="font-medium">{req.from_location || '?'} → {req.to_location || '?'}</span>
                        </div>
                      )}

                      {/* Дата трансфера */}
                      {req.preferred_date && (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-muted-foreground">Дата:</span>
                          <span className="font-medium">{new Date(req.preferred_date).toLocaleDateString('ru-RU')}</span>
                        </div>
                      )}

                      {/* Комментарий и кнопка */}
                      <div className="pt-3 border-t flex items-start justify-between gap-4">
                        <div className="flex-1">
                          {req.comment && (
                            <>
                              <p className="text-sm text-muted-foreground mb-2">Комментарий:</p>
                              <p className="text-sm">{req.comment}</p>
                            </>
                          )}
                        </div>
                        <div className="min-w-[200px] flex justify-center">
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-xs"
                          >
                            Задать вопрос
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Layout>
  );
}
