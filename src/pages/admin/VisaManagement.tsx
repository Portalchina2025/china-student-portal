import { useEffect,useState } from "react";
import { Calendar, Clock, DollarSign, Info, MapPin, Settings, Trash2,User } from "lucide-react";

import { supabase } from "@shared/api/supabase/client";
import { useToast } from "@shared/hooks/use-toast";
import { getErrorMessage } from '@shared/lib/error';
import { EDIT_DIALOG_STYLES } from "@shared/styles/editDialogStyles";
import { Badge } from "@shared/ui/badge";
import { Button } from "@shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@shared/ui/card";
import { Column,DataTable } from "@shared/ui/data-table/DataTable";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@shared/ui/dialog";
import { Input } from "@shared/ui/input";
import { Label } from "@shared/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@shared/ui/select";

interface VisaRequest {
  id: string;
  student_id: string;
  city: string;
  preferred_date: string;
  status: string;
  current_step: number;
  created_at: string;
  student_first_name: string;
  student_last_name: string;
  student_email: string;
}

interface VisaSettings {
  cost: number;
  processing_time: string;
  included_services: string;
  parent_visa_contact: string;
  instruction_url: string;
}

const VISA_STEPS = [
  { value: 1, label: 'Сбор документов' },
  { value: 2, label: 'Ожидание одобрения' },
  { value: 3, label: 'Запрос доп. документов' },
  { value: 4, label: 'Подача документов' },
  { value: 5, label: 'Документы в посольстве' },
  { value: 6, label: 'Паспорт получен' },
];

export default function VisaManagement() {
  const { toast } = useToast();
  const [visaRequests, setVisaRequests] = useState<VisaRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isSettingsDialogOpen, setIsSettingsDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<VisaRequest | null>(null);
  const [editFormData, setEditFormData] = useState<{
    current_step: number;
    city: string;
    preferred_date: string;
  }>({
    current_step: 1,
    city: '',
    preferred_date: ''
  });
  const [visaSettings, setVisaSettings] = useState<VisaSettings>({
    cost: 20000,
    processing_time: '5-7 рабочих дней',
    included_services: 'Включены сборы, подача и получение',
    parent_visa_contact: '@admin',
    instruction_url: ''
  });
  const [settingsId, setSettingsId] = useState<string>('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch visa requests
      const { data: requestsData, error: requestsError } = await supabase
        .from('visa_requests')
        .select(`
          *,
          profiles!visa_requests_student_id_fkey (
            first_name,
            last_name,
            email
          )
        `)
        .order('created_at', { ascending: false });

      if (requestsError) throw requestsError;

      // Transform data to flat structure
      const transformedData = (requestsData || []).map((req: any) => ({
        id: req.id,
        student_id: req.student_id,
        city: req.city,
        preferred_date: req.preferred_date,
        status: req.status || 'pending',
        current_step: req.current_step || 1,
        created_at: req.created_at,
        student_first_name: req.profiles?.first_name || '',
        student_last_name: req.profiles?.last_name || '',
        student_email: req.profiles?.email || '',
      }));

      setVisaRequests(transformedData);

      // Fetch visa settings
      const { data: settingsData, error: settingsError } = await supabase
        .from('visa_settings')
        .select('*')
        .limit(1)
        .single();

      if (!settingsError && settingsData) {
        setVisaSettings(settingsData);
        setSettingsId(settingsData.id);
      }
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error),
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    try {
      const { error } = await supabase
        .from('visa_settings')
        .update({
          cost: visaSettings.cost,
          processing_time: visaSettings.processing_time,
          included_services: visaSettings.included_services,
          parent_visa_contact: visaSettings.parent_visa_contact,
          instruction_url: visaSettings.instruction_url,
        })
        .eq('id', settingsId);

      if (error) throw error;

      toast({
        variant: "success",
        title: "Успешно",
        description: "Настройки визового сервиса обновлены",
      });

      setIsSettingsDialogOpen(false);
      fetchData();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error),
        variant: "destructive",
      });
    }
  };

  const handleSaveRequest = async () => {
    if (!selectedRequest) return;

    try {
      const { error } = await supabase
        .from('visa_requests')
        .update({
          current_step: editFormData.current_step,
          city: editFormData.city,
          preferred_date: editFormData.preferred_date,
        })
        .eq('id', selectedRequest.id);

      if (error) throw error;

      toast({
        variant: "success",
        title: "Успешно",
        description: "Заявка обновлена",
      });

      setIsEditDialogOpen(false);
      fetchData();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error),
        variant: "destructive",
      });
    }
  };

  const handleDeleteRequest = async () => {
    if (!selectedRequest) return;

    if (!confirm("Удалить заявку на визу?")) return;

    try {
      const { error } = await supabase
        .from('visa_requests')
        .delete()
        .eq('id', selectedRequest.id);

      if (error) throw error;

      toast({
        variant: "success",
        title: "Успешно",
        description: "Заявка на визу удалена",
      });

      setIsEditDialogOpen(false);
      fetchData();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error),
        variant: "destructive",
      });
    }
  };

  const getStepBadge = (currentStep: number) => {
    const step = VISA_STEPS.find(s => s.value === currentStep);
    if (!step) return { label: 'Неизвестно', variant: 'secondary' as const, className: 'bg-gray-400' };

    if (currentStep === 6) {
      // Паспорт получен - завершено
      return { label: step.label, variant: 'default' as const, className: 'bg-green-500' };
    } else {
      // Любой шаг от 1 до 5 - в процессе
      return { label: step.label, variant: 'default' as const, className: 'bg-yellow-500' };
    }
  };

  const columns: Column<VisaRequest>[] = [
    {
      key: "student",
      label: "Студент",
      width: "2fr",
      sortable: true,
      sortFn: (a, b) => `${a.student_last_name} ${a.student_first_name}`.localeCompare(`${b.student_last_name} ${b.student_first_name}`),
      render: (request) => (
        <div>
          <p className="font-medium">{`${request.student_last_name} ${request.student_first_name}`}</p>
          <p className="text-xs text-muted-foreground">{request.student_email}</p>
        </div>
      ),
    },
    {
      key: "city",
      label: "Город подачи",
      width: "1fr",
      sortable: true,
      sortFn: (a, b) => (a.city || '').localeCompare(b.city || ''),
      render: (request) => (
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">{request.city}</span>
        </div>
      ),
    },
    {
      key: "preferred_date",
      label: "Дата выезда",
      width: "1fr",
      sortable: true,
      sortFn: (a, b) => new Date(a.preferred_date).getTime() - new Date(b.preferred_date).getTime(),
      render: (request) => (
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">
            {new Date(request.preferred_date).toLocaleDateString('ru-RU')}
          </span>
        </div>
      ),
    },
    {
      key: "created_at",
      label: "Дата заявки",
      width: "1fr",
      sortable: true,
      sortFn: (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      render: (request) => (
        <span className="text-sm text-muted-foreground">
          {new Date(request.created_at).toLocaleDateString('ru-RU')}
        </span>
      ),
    },
    {
      key: "status",
      label: "Статус процесса",
      width: "1.5fr",
      sortable: true,
      sortFn: (a, b) => a.current_step - b.current_step,
      render: (request) => {
        const badge = getStepBadge(request.current_step);
        return (
          <Badge variant={badge.variant} className={badge.className}>
            {badge.label}
          </Badge>
        );
      },
    },
  ];

  const searchFn = (request: VisaRequest, query: string) => {
    const searchLower = query.toLowerCase();
    return (
      request.student_first_name?.toLowerCase().includes(searchLower) ||
      request.student_last_name?.toLowerCase().includes(searchLower) ||
      request.student_email?.toLowerCase().includes(searchLower) ||
      request.city?.toLowerCase().includes(searchLower)
    );
  };

  return (
    
      <div className="space-y-6">
        {/* Edit Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
            <DialogHeader>
              <DialogTitle>Заявка на визу</DialogTitle>
            </DialogHeader>

            {selectedRequest && (
              <>
                <div className={EDIT_DIALOG_STYLES.scrollableArea}>
                  {/* КАРТОЧКА 1: Информация о заявке */}
                  <Card className={EDIT_DIALOG_STYLES.card}>
                    <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                      <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                        <User className={EDIT_DIALOG_STYLES.icon} />
                        <span>Информация о заявке</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={EDIT_DIALOG_STYLES.verticalStack}>
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Студент</Label>
                          <Input
                            value={`${selectedRequest.student_last_name} ${selectedRequest.student_first_name}`}
                            readOnly
                            className="bg-muted/50"
                          />
                        </div>

                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Email</Label>
                          <Input
                            value={selectedRequest.student_email}
                            readOnly
                            className="bg-muted/50"
                          />
                        </div>

                        <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
                          <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                            <Label className={EDIT_DIALOG_STYLES.label}>Город подачи</Label>
                            <Input
                              value={editFormData.city}
                              onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                              className={EDIT_DIALOG_STYLES.input}
                              placeholder="Город"
                            />
                          </div>

                          <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                            <Label className={EDIT_DIALOG_STYLES.label}>Дата выезда</Label>
                            <Input
                              type="date"
                              value={editFormData.preferred_date}
                              onChange={(e) => setEditFormData({ ...editFormData, preferred_date: e.target.value })}
                              className={EDIT_DIALOG_STYLES.input}
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* КАРТОЧКА 2: Статус процесса */}
                  <Card className={EDIT_DIALOG_STYLES.card}>
                    <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                      <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                        <Settings className={EDIT_DIALOG_STYLES.icon} />
                        <span>Статус процесса оформления</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                        <Label className={EDIT_DIALOG_STYLES.label}>Текущий шаг процесса</Label>
                        <Select
                          value={editFormData.current_step.toString()}
                          onValueChange={(value) => setEditFormData({ current_step: parseInt(value) })}
                        >
                          <SelectTrigger className={EDIT_DIALOG_STYLES.input}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {VISA_STEPS.map((step) => (
                              <SelectItem key={step.value} value={step.value.toString()}>
                                {step.value}. {step.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground mt-1">
                          Студент увидит актуальный статус процесса в своем личном кабинете
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                </div>

                {/* Кнопки действий */}
                <div className={EDIT_DIALOG_STYLES.actionButtons}>
                  <Button className={EDIT_DIALOG_STYLES.primaryButton} onClick={handleSaveRequest}>
                    Сохранить изменения
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDeleteRequest}
                    title="Удалить заявку"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        {/* Settings Dialog */}
        <Dialog open={isSettingsDialogOpen} onOpenChange={setIsSettingsDialogOpen}>
          <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
            <DialogHeader>
              <DialogTitle>Настройки визового сервиса</DialogTitle>
            </DialogHeader>

            <div className={EDIT_DIALOG_STYLES.scrollableArea}>
              <Card className={EDIT_DIALOG_STYLES.card}>
                <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                  <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                    <Settings className={EDIT_DIALOG_STYLES.icon} />
                    <span>Параметры визового сервиса</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={EDIT_DIALOG_STYLES.verticalStack}>
                    <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
                      <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                        <Label className={EDIT_DIALOG_STYLES.label}>Стоимость услуги (руб)</Label>
                        <Input
                          type="number"
                          value={visaSettings.cost}
                          onChange={(e) =>
                            setVisaSettings({ ...visaSettings, cost: parseInt(e.target.value) || 0 })
                          }
                          className={EDIT_DIALOG_STYLES.input}
                        />
                      </div>

                      <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                        <Label className={EDIT_DIALOG_STYLES.label}>Срок оформления</Label>
                        <Input
                          value={visaSettings.processing_time}
                          onChange={(e) =>
                            setVisaSettings({ ...visaSettings, processing_time: e.target.value })
                          }
                          className={EDIT_DIALOG_STYLES.input}
                        />
                      </div>
                    </div>

                    <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                      <Label className={EDIT_DIALOG_STYLES.label}>Что включено в услугу</Label>
                      <Input
                        value={visaSettings.included_services}
                        onChange={(e) =>
                          setVisaSettings({ ...visaSettings, included_services: e.target.value })
                        }
                        className={EDIT_DIALOG_STYLES.input}
                      />
                    </div>

                    <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                      <Label className={EDIT_DIALOG_STYLES.label}>Контакт для виз родителей</Label>
                      <Input
                        value={visaSettings.parent_visa_contact}
                        onChange={(e) =>
                          setVisaSettings({ ...visaSettings, parent_visa_contact: e.target.value })
                        }
                        className={EDIT_DIALOG_STYLES.input}
                        placeholder="@username или ссылка"
                      />
                    </div>

                    <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                      <Label className={EDIT_DIALOG_STYLES.label}>Ссылка на инструкцию по подаче</Label>
                      <Input
                        value={visaSettings.instruction_url}
                        onChange={(e) =>
                          setVisaSettings({ ...visaSettings, instruction_url: e.target.value })
                        }
                        className={EDIT_DIALOG_STYLES.input}
                        placeholder="https://example.com/instruction.pdf"
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Ссылка на пошаговую инструкцию по самостоятельной подаче документов
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className={EDIT_DIALOG_STYLES.actionButtons}>
              <Button onClick={handleSaveSettings} className={EDIT_DIALOG_STYLES.primaryButton}>
                Сохранить настройки
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Header with Settings Button */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Визы</h1>
            <p className="text-muted-foreground">Управление заявками на визу</p>
          </div>
          <Button
            onClick={() => setIsSettingsDialogOpen(true)}
            className="bg-primary hover:bg-primary/90 flex items-center gap-2"
          >
            <Settings className="h-4 w-4" />
            Настройки
          </Button>
        </div>

        {/* Data Table */}
        <DataTable
          data={visaRequests}
          columns={columns}
          onRowClick={(request) => {
            setSelectedRequest(request);
            setEditFormData({
              current_step: request.current_step,
              city: request.city,
              preferred_date: request.preferred_date,
            });
            setIsEditDialogOpen(true);
          }}
          searchPlaceholder="Поиск по студенту, email, городу..."
          searchFn={searchFn}
          emptyMessage="Заявок на визу пока нет"
          loading={loading}
          getRowKey={(request) => request.id}
        />
      </div>
    
  );
}
