import { useState, useEffect } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Mail, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { DataTable, Column } from "@/components/DataTable";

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
    } catch (error: any) {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAdmin = async () => {
    if (!newAdmin.email || !newAdmin.last_name || !newAdmin.first_name) {
      toast({
        title: "Ошибка",
        description: "Заполните все обязательные поля",
        variant: "destructive",
      });
      return;
    }

    setCreateLoading(true);
    try {
      const { error } = await supabase.functions.invoke("create-admin", {
        body: newAdmin,
      });

      if (error) throw error;

      toast({
        title: "Успешно",
        description: "Администратор создан, учетные данные отправлены на email",
      });

      setIsCreateDialogOpen(false);
      setNewAdmin({ email: "", last_name: "", first_name: "", middle_name: "" });
      fetchAdmins();
    } catch (error: any) {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeleteAdmin = async (adminId: string) => {
    try {
      // Delete user from auth
      const { error: authError } = await supabase.auth.admin.deleteUser(adminId);
      if (authError) throw authError;

      // Profile will be deleted automatically via cascade
      toast({
        title: "Успешно",
        description: "Администратор удален",
      });

      fetchAdmins();
    } catch (error: any) {
      toast({
        title: "Ошибка",
        description: error.message,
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

      toast({ title: "Успешно", description: "Профиль администратора обновлен" });
      setIsEditDialogOpen(false);
      setSelectedAdmin(null);
      fetchAdmins();
    } catch (error: any) {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <AdminLayout currentPage="admins">
      <div className="flex flex-col gap-6">
        {/* Edit Admin Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Профиль администратора</DialogTitle>
            </DialogHeader>
            {selectedAdmin && (
              <div className="space-y-4">
                <div>
                  <Label>Email *</Label>
                  <Input
                    type="email"
                    value={selectedAdmin.email}
                    onChange={(e) =>
                      setSelectedAdmin({ ...selectedAdmin, email: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <Label>Фамилия *</Label>
                  <Input
                    value={selectedAdmin.last_name}
                    onChange={(e) =>
                      setSelectedAdmin({ ...selectedAdmin, last_name: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <Label>Имя *</Label>
                  <Input
                    value={selectedAdmin.first_name}
                    onChange={(e) =>
                      setSelectedAdmin({ ...selectedAdmin, first_name: e.target.value })
                    }
                    required
                  />
                </div>
                <div>
                  <Label>Отчество</Label>
                  <Input
                    value={selectedAdmin.middle_name || ""}
                    onChange={(e) =>
                      setSelectedAdmin({ ...selectedAdmin, middle_name: e.target.value })
                    }
                  />
                </div>
                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={handleSaveAdmin}
                    className="flex-1 bg-accent hover:bg-accent/90 text-white"
                  >
                    Сохранить изменения
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive" className="flex-1">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Удалить администратора
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Удалить администратора?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Это действие нельзя отменить. Учетная запись{" "}
                          <strong>{selectedAdmin.email}</strong> будет удалена навсегда.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Отмена</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => {
                            handleDeleteAdmin(selectedAdmin.id);
                            setIsEditDialogOpen(false);
                            setSelectedAdmin(null);
                          }}
                          className="bg-destructive hover:bg-destructive/90"
                        >
                          Удалить
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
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
                <Button className="bg-accent hover:bg-accent/90 text-white">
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
                    className="w-full bg-accent hover:bg-accent/90 text-white"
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
    </AdminLayout>
  );
}
