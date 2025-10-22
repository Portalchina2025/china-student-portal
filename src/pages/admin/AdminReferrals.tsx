import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Search,
  ChevronUp,
  ChevronDown,
  Users,
  User,
  UserPlus,
  Settings,
  Trash2,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { EDIT_DIALOG_STYLES } from "@/styles/editDialogStyles";
import { logAdminActivity } from "@/lib/activityLog";

// Status info for referral requests
const getReferralStatusInfo = (status: string) => {
  switch (status) {
    case 'pending':
      return { label: 'Ожидает', variant: 'secondary' as const };
    case 'contacted':
      return { label: 'Связались', variant: 'default' as const };
    case 'rejected':
      return { label: 'Отклонено', variant: 'destructive' as const };
    default:
      return { label: status, variant: 'secondary' as const };
  }
};

export default function AdminReferrals() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"created_at" | "status">("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [requests, setRequests] = useState<any[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [originalStatus, setOriginalStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from('partnership_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      setRequests(data || []);
    }

    setLoading(false);
  };

  const handleUpdateRequest = async () => {
    if (!selectedRequest) return;

    const { error } = await supabase
      .from('partnership_requests')
      .update({
        status: selectedRequest.status
      })
      .eq('id', selectedRequest.id);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      // Log update activity
      await logAdminActivity({
        actionType: 'edit',
        entityType: 'referral_request',
        entityId: selectedRequest.id,
        entityName: `${selectedRequest.telegram} → ${selectedRequest.friend_telegram}`,
        details: { status: selectedRequest.status },
      });

      toast({ title: "Успешно", description: "Статус обновлён" });
      // Обновляем оригинальный статус, чтобы диалог не закрывался
      setOriginalStatus(selectedRequest.status);
      fetchData();
    }
  };

  const handleDeleteRequest = async (requestId: string) => {
    try {
      const req = requests.find(r => r.id === requestId);

      const { error } = await supabase
        .from('partnership_requests')
        .delete()
        .eq('id', requestId);

      if (error) {
        toast({
          title: "Ошибка",
          description: error.message,
          variant: "destructive"
        });
        return;
      }

      await logAdminActivity({
        actionType: 'delete',
        entityType: 'referral_request',
        entityId: requestId,
        entityName: `${req?.telegram || 'Unknown'} → ${req?.friend_telegram || 'Unknown'}`,
      });

      toast({ title: "Успешно", description: "Заявка удалена" });
      await fetchData();
    } catch (err) {
      toast({
        title: "Ошибка",
        description: "Не удалось удалить заявку",
        variant: "destructive"
      });
    }
  };

  const toggleSort = (column: "created_at" | "status") => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("desc");
    }
  };

  const SortIcon = ({ column }: { column: typeof sortBy }) => {
    if (sortBy !== column) return <ChevronUp className="h-4 w-4 opacity-30" />;
    return sortOrder === "asc" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />;
  };

  // Filtering and sorting
  const filteredRequests = requests
    .filter(req => {
      const matchesSearch =
        req.telegram?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.phone?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.friend_telegram?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.friend_phone?.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === "all" || req.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      let compareResult = 0;

      if (sortBy === "created_at") {
        compareResult = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      } else if (sortBy === "status") {
        compareResult = (a.status || '').localeCompare(b.status || '');
      }

      return sortOrder === "asc" ? compareResult : -compareResult;
    });

  if (loading) {
    return (
      
        <div className="flex items-center justify-center h-64">
          <div className="text-muted-foreground">Загрузка...</div>
        </div>
      
    );
  }

  return (
    
      <div className="space-y-6">
        {/* Filters and Search */}
        <div className="flex gap-4 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск по Telegram или телефону..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-white"
            />
          </div>

          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[220px] bg-white">
              <SelectValue placeholder="Статус" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все статусы</SelectItem>
              <SelectItem value="pending">Ожидает</SelectItem>
              <SelectItem value="contacted">Связались</SelectItem>
              <SelectItem value="rejected">Отклонено</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Requests List */}
        {filteredRequests.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Нет заявок</p>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="p-0">
              {/* Header */}
              <div className="grid grid-cols-[1.5fr,1.5fr,1.5fr,1.5fr,1fr,1fr] gap-4 p-4 border-b bg-muted/30 text-sm font-bold text-foreground">
                <div>Telegram студента</div>
                <div>Телефон студента</div>
                <div>Telegram друга</div>
                <div>Телефон друга</div>
                <div
                  className="flex items-center gap-1 cursor-pointer hover:text-accent"
                  onClick={() => toggleSort("status")}
                >
                  Статус
                  <SortIcon column="status" />
                </div>
                <div
                  className="flex items-center gap-1 cursor-pointer hover:text-accent"
                  onClick={() => toggleSort("created_at")}
                >
                  Создано
                  <SortIcon column="created_at" />
                </div>
              </div>

              {/* Rows */}
              {filteredRequests.map((req) => {
                const statusInfo = getReferralStatusInfo(req.status);

                return (
                  <div
                    key={req.id}
                    className="grid grid-cols-[1.5fr,1.5fr,1.5fr,1.5fr,1fr,1fr] gap-4 p-4 border-b hover:bg-muted/50 items-center text-sm cursor-pointer transition-colors"
                    onClick={() => {
                      setSelectedRequest(req);
                      setOriginalStatus(req.status);
                    }}
                  >
                    <div className="truncate">{req.telegram || '—'}</div>
                    <div className="truncate">{req.phone || '—'}</div>
                    <div className="truncate">{req.friend_telegram || '—'}</div>
                    <div className="truncate">{req.friend_phone || '—'}</div>
                    <div>
                      <Badge variant={statusInfo.variant}>
                        {statusInfo.label}
                      </Badge>
                    </div>
                    <div className="text-muted-foreground">
                      {new Date(req.created_at).toLocaleDateString('ru-RU')}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        {/* Edit Dialog */}
        <Dialog open={!!selectedRequest} onOpenChange={(open) => !open && setSelectedRequest(null)}>
          <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
            <DialogHeader>
              <DialogTitle>Реферальная заявка</DialogTitle>
            </DialogHeader>

            {selectedRequest && (
              <>
                {/* Прокручиваемая область с карточками */}
                <div className={EDIT_DIALOG_STYLES.scrollableArea}>

                  {/* КАРТОЧКА 1: Информация о студенте */}
                  <Card className={EDIT_DIALOG_STYLES.card}>
                    <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                      <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                        <User className={EDIT_DIALOG_STYLES.icon} />
                        <span>Информация о студенте</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
                        {/* Telegram студента */}
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Telegram студента</Label>
                          <Input
                            value={selectedRequest.telegram || ''}
                            disabled
                            className={EDIT_DIALOG_STYLES.input}
                          />
                        </div>

                        {/* Телефон студента */}
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Телефон студента</Label>
                          <Input
                            value={selectedRequest.phone || ''}
                            disabled
                            className={EDIT_DIALOG_STYLES.input}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* КАРТОЧКА 2: Информация о друге */}
                  <Card className={EDIT_DIALOG_STYLES.card}>
                    <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                      <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                        <UserPlus className={EDIT_DIALOG_STYLES.icon} />
                        <span>Информация о друге</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
                        {/* Telegram друга */}
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Telegram друга</Label>
                          <Input
                            value={selectedRequest.friend_telegram || ''}
                            disabled
                            className={EDIT_DIALOG_STYLES.input}
                          />
                        </div>

                        {/* Телефон друга */}
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Телефон друга</Label>
                          <Input
                            value={selectedRequest.friend_phone || ''}
                            disabled
                            className={EDIT_DIALOG_STYLES.input}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* КАРТОЧКА 3: Статус заявки */}
                  <Card className={EDIT_DIALOG_STYLES.card}>
                    <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                      <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                        <Settings className={EDIT_DIALOG_STYLES.icon} />
                        <span>Статус заявки</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                        <Label className={EDIT_DIALOG_STYLES.label}>Статус</Label>
                        <Select
                          value={selectedRequest.status}
                          onValueChange={(value) => setSelectedRequest({ ...selectedRequest, status: value })}
                        >
                          <SelectTrigger className={EDIT_DIALOG_STYLES.input}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pending">Ожидает</SelectItem>
                            <SelectItem value="contacted">Связались</SelectItem>
                            <SelectItem value="rejected">Отклонено</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Кнопки действий */}
                <div className={EDIT_DIALOG_STYLES.actionButtons}>
                  <Button
                    className={EDIT_DIALOG_STYLES.primaryButton}
                    onClick={handleUpdateRequest}
                  >
                    Сохранить изменения
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={async () => {
                      if (confirm("Удалить эту заявку?")) {
                        await handleDeleteRequest(selectedRequest.id);
                        setSelectedRequest(null);
                      }
                    }}
                    title="Удалить заявку"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    
  );
}
