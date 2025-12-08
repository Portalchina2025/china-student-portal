import { useEffect,useState } from "react";
import { Mail, Plus, Trash2, User } from "lucide-react";

import { supabase } from "@shared/api/supabase/client";
import { useToast } from "@shared/hooks/use-toast";
import { logAdminActivity } from "@shared/lib/activityLog";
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
  DialogTrigger,
} from "@shared/ui/dialog";
import { Input } from "@shared/ui/input";
import { Label } from "@shared/ui/label";

interface Admin {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  middle_name?: string | null;
  created_at: string;
}

export default function Admins() {
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [selectedAdmin, setSelectedAdmin] = useState<Admin | null>(null);
  const { toast } = useToast();

  const [newAdmin, setNewAdmin] = useState({
    email: "",
    last_name: "",
    first_name: "",
    middle_name: "",
  });

  useEffect(() => {
    fetchAdmins();
  }, []);

  const fetchAdmins = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("role", "admin")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAdmins(data || []);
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

  const handleCreateAdmin = async () => {
    if (!newAdmin.email || !newAdmin.last_name || !newAdmin.first_name) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: "Заполните все обязательные поля",
        variant: "destructive",
      });
      return;
    }

    setCreateLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("create-admin", {
        body: newAdmin,
      });

      if (error) throw error;

      // Log create activity
      if (data?.user_id) {
        await logAdminActivity({
          actionType: 'create',
          entityType: 'admin',
          entityId: data.user_id,
          entityName: `${newAdmin.last_name} ${newAdmin.first_name}`,
          details: { email: newAdmin.email },
        });
      }

      toast({
        variant: "success",
        title: "Успешно",
        description: "Администратор создан, учетные данные отправлены на email",
      });

      setIsCreateDialogOpen(false);
      setNewAdmin({ email: "", last_name: "", first_name: "", middle_name: "" });
      fetchAdmins();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error),
        variant: "destructive",
      });
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeleteAdmin = async (adminId: string) => {
    try {
      // Get admin info before deletion
      const admin = admins.find(a => a.id === adminId);
      const adminName = admin ? `${admin.last_name} ${admin.first_name}` : 'Неизвестный администратор';

      // Call Edge Function to delete admin (uses SERVICE_ROLE_KEY)
      const { data, error } = await supabase.functions.invoke("delete-admin", {
        body: { adminId },
      });

      if (error) {
        console.error("Delete admin error:", error);
        throw new Error(getErrorMessage(error) || "Не удалось удалить администратора");
      }

      // Check if function returned an error in data
      if (data?.error) {
        throw new Error(data.error);
      }

      // Log deletion
      await logAdminActivity({
        actionType: 'delete',
        entityType: 'admin',
        entityId: adminId,
        entityName: adminName,
        details: admin ? { email: admin.email } : undefined,
      });

      toast({
        variant: "success",
        title: "Успешно",
        description: "Администратор удален",
      });

      fetchAdmins();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error) || "Не удалось удалить администратора",
        variant: "destructive",
      });
    }
  };

  const columns: Column<Admin>[] = [
    {
      key: "name",
      label: "Администратор",
      width: "2fr",
      sortable: true,
      sortFn: (a, b) => (a.last_name || "").localeCompare(b.last_name || ""),
      render: (admin) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
            <User className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="font-medium">{`${admin.last_name} ${admin.first_name}${admin.middle_name ? ' ' + admin.middle_name : ''}`}</p>
          </div>
        </div>
      ),
    },
    {
      key: "email",
      label: "Email",
      width: "2fr",
      sortable: true,
      sortFn: (a, b) => (a.email || "").localeCompare(b.email || ""),
      render: (admin) => (
        <div className="flex items-center gap-2">
          <Mail className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm">{admin.email}</span>
        </div>
      ),
    },
    {
      key: "created_at",
      label: "Дата создания",
      width: "1.5fr",
      sortable: true,
      sortFn: (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      render: (admin) => (
        <span className="text-sm">
          {new Date(admin.created_at).toLocaleDateString("ru-RU", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </span>
      ),
    },
  ];

  const searchFn = (admin: Admin, query: string) => {
    const searchLower = query.toLowerCase();
    return (
      admin.last_name?.toLowerCase().includes(searchLower) ||
      admin.first_name?.toLowerCase().includes(searchLower) ||
      admin.middle_name?.toLowerCase().includes(searchLower) ||
      admin.email?.toLowerCase().includes(searchLower)
    );
  };

  const handleSaveAdmin = async () => {
    if (!selectedAdmin) return;

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          first_name: selectedAdmin.first_name,
          last_name: selectedAdmin.last_name,
          middle_name: selectedAdmin.middle_name,
          email: selectedAdmin.email,
        })
        .eq("id", selectedAdmin.id);

      if (error) throw error;

      // Log edit activity
      await logAdminActivity({
        actionType: 'edit',
        entityType: 'admin',
        entityId: selectedAdmin.id,
        entityName: `${selectedAdmin.last_name} ${selectedAdmin.first_name}`,
        details: { email: selectedAdmin.email },
      });

      toast({
        variant: "success",
        title: "Успешно", description: "Профиль администратора обновлен" });
      setIsEditDialogOpen(false);
      setSelectedAdmin(null);
      fetchAdmins();
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Ошибка",
        description: getErrorMessage(error),
        variant: "destructive",
      });
    }
  };

  return (
    
      <div className="flex flex-col gap-6">
        {/* Edit Admin Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
            <DialogHeader>
              <DialogTitle>Профиль администратора</DialogTitle>
            </DialogHeader>
            {selectedAdmin && (
              <>
                {/* Прокручиваемая область с карточками */}
                <div className={EDIT_DIALOG_STYLES.scrollableArea}>

                  {/* КАРТОЧКА 1: Личные данные */}
                  <Card className={EDIT_DIALOG_STYLES.card}>
                    <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                      <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                        <User className={EDIT_DIALOG_STYLES.icon} />
                        <span>Личные данные</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={EDIT_DIALOG_STYLES.verticalStack}>
                        {/* Первая строка: Фамилия и Имя */}
                        <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
                          {/* Фамилия */}
                          <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                            <Label className={EDIT_DIALOG_STYLES.label}>Фамилия *</Label>
                            <Input
                              value={selectedAdmin.last_name}
                              onChange={(e) =>
                                setSelectedAdmin({ ...selectedAdmin, last_name: e.target.value })
                              }
                              className={EDIT_DIALOG_STYLES.input}
                              required
                            />
                          </div>

                          {/* Имя */}
                          <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                            <Label className={EDIT_DIALOG_STYLES.label}>Имя *</Label>
                            <Input
                              value={selectedAdmin.first_name}
                              onChange={(e) =>
                                setSelectedAdmin({ ...selectedAdmin, first_name: e.target.value })
                              }
                              className={EDIT_DIALOG_STYLES.input}
                              required
                            />
                          </div>
                        </div>

                        {/* Вторая строка: Отчество */}
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Отчество</Label>
                          <Input
                            value={selectedAdmin.middle_name || ""}
                            onChange={(e) =>
                              setSelectedAdmin({ ...selectedAdmin, middle_name: e.target.value })
                            }
                            className={EDIT_DIALOG_STYLES.input}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* КАРТОЧКА 2: Контактные данные */}
                  <Card className={EDIT_DIALOG_STYLES.card}>
                    <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                      <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                        <Mail className={EDIT_DIALOG_STYLES.icon} />
                        <span>Контактные данные</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                        <Label className={EDIT_DIALOG_STYLES.label}>Email *</Label>
                        <div className="relative">
                          <Mail className={EDIT_DIALOG_STYLES.inputIcon} />
                          <Input
                            type="email"
                            value={selectedAdmin.email}
                            onChange={(e) =>
                              setSelectedAdmin({ ...selectedAdmin, email: e.target.value })
                            }
                            className={EDIT_DIALOG_STYLES.inputWithIcon}
                            required
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Кнопки действий */}
                <div className={EDIT_DIALOG_STYLES.actionButtons}>
                  <Button
                    onClick={handleSaveAdmin}
                    className={EDIT_DIALOG_STYLES.primaryButton}
                  >
                    Сохранить изменения
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      if (confirm(`Удалить администратора ${selectedAdmin.email}?`)) {
                        handleDeleteAdmin(selectedAdmin.id);
                        setIsEditDialogOpen(false);
                        setSelectedAdmin(null);
                      }
                    }}
                    title="Удалить администратора"
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>

        <DataTable
          data={admins}
          columns={columns}
          onRowClick={(admin) => {
            setSelectedAdmin(admin);
            setIsEditDialogOpen(true);
          }}
          searchPlaceholder="Поиск по фамилии, имени, отчеству, email..."
          searchFn={searchFn}
          emptyMessage="Администраторы не найдены"
          emptyDescription="Добавьте первого администратора"
          loading={loading}
          customActions={
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90 text-white">
                  <Plus className="h-4 w-4 mr-2" />
                  Добавить администратора
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Новый администратор</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Email *</Label>
                    <Input
                      type="email"
                      value={newAdmin.email}
                      onChange={(e) =>
                        setNewAdmin({ ...newAdmin, email: e.target.value })
                      }
                      placeholder="admin@company.com"
                      required
                    />
                  </div>
                  <div>
                    <Label>Фамилия *</Label>
                    <Input
                      value={newAdmin.last_name}
                      onChange={(e) =>
                        setNewAdmin({ ...newAdmin, last_name: e.target.value })
                      }
                      placeholder="Иванов"
                      required
                    />
                  </div>
                  <div>
                    <Label>Имя *</Label>
                    <Input
                      value={newAdmin.first_name}
                      onChange={(e) =>
                        setNewAdmin({ ...newAdmin, first_name: e.target.value })
                      }
                      placeholder="Иван"
                      required
                    />
                  </div>
                  <div>
                    <Label>Отчество</Label>
                    <Input
                      value={newAdmin.middle_name}
                      onChange={(e) =>
                        setNewAdmin({ ...newAdmin, middle_name: e.target.value })
                      }
                      placeholder="Иванович (необязательно)"
                    />
                  </div>
                  <div className="bg-muted p-3 rounded-lg text-sm">
                    <p className="text-muted-foreground">
                      <strong>Важно:</strong> Пароль будет сгенерирован автоматически
                      и отправлен на указанный email.
                    </p>
                  </div>
                  <Button
                    onClick={handleCreateAdmin}
                    className="w-full bg-primary hover:bg-primary/90 text-white"
                    disabled={
                      createLoading || !newAdmin.email || !newAdmin.last_name || !newAdmin.first_name
                    }
                  >
                    {createLoading ? "Создание..." : "Создать администратора"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          }
          getRowKey={(admin) => admin.id}
        />
      </div>
    
  );
}
