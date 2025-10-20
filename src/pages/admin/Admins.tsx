import { useState, useEffect } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Search, Trash2, Shield, Mail, User } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

interface Admin {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  middle_name?: string | null;
  created_at: string;
}

export default function Admins() {
  const [searchQuery, setSearchQuery] = useState("");
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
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

  const filteredAdmins = admins.filter(
    (admin) =>
      admin.last_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      admin.first_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      admin.middle_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      admin.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AdminLayout currentPage="admins">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold flex items-center gap-2">
              <Shield className="h-8 w-8 text-primary" />
              Администраторы
            </h1>
            <p className="text-muted-foreground">
              Управление учетными записями администраторов ({admins.length})
            </p>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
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
                  className="w-full"
                  disabled={
                    createLoading || !newAdmin.email || !newAdmin.last_name || !newAdmin.first_name
                  }
                >
                  {createLoading ? "Создание..." : "Создать администратора"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск администраторов..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {loading ? (
          <div className="text-center py-8">Загрузка...</div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Список администраторов</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Администратор</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Дата создания</TableHead>
                    <TableHead className="text-right">Действия</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAdmins.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center py-8">
                        Администраторы не найдены
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredAdmins.map((admin) => (
                      <TableRow key={admin.id}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                              <User className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{`${admin.first_name} ${admin.last_name}`}</p>
                              <Badge variant="secondary" className="text-xs mt-1">
                                Администратор
                              </Badge>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            {admin.email}
                          </div>
                        </TableCell>
                        <TableCell>
                          {new Date(admin.created_at).toLocaleDateString("ru-RU", {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })}
                        </TableCell>
                        <TableCell className="text-right">
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Удалить администратора?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  Это действие нельзя отменить. Учетная запись{" "}
                                  <strong>{admin.email}</strong> будет удалена
                                  навсегда.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Отмена</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteAdmin(admin.id)}
                                  className="bg-destructive hover:bg-destructive/90"
                                >
                                  Удалить
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
