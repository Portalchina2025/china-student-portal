import { useState, useEffect } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileText, MessageSquare } from "lucide-react";

export default function VisaManagement() {
  const { toast } = useToast();
  const [content, setContent] = useState("");
  const [visaRequests, setVisaRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const [infoRes, requestsRes] = await Promise.all([
      supabase.from('visa_info').select('*').single(),
      supabase
        .from('visa_requests')
        .select('*, student:profiles!visa_requests_student_id_fkey(full_name, email, phone)')
        .order('created_at', { ascending: false })
    ]);

    if (infoRes.error && infoRes.error.code !== 'PGRST116') {
      toast({ title: "Ошибка", description: infoRes.error.message, variant: "destructive" });
    } else if (infoRes.data) {
      setContent(infoRes.data.content);
    }

    if (!requestsRes.error) {
      setVisaRequests(requestsRes.data || []);
    }

    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    
    const { data: existing } = await supabase
      .from('visa_info')
      .select('id')
      .single();

    let error;
    if (existing) {
      const result = await supabase
        .from('visa_info')
        .update({ content })
        .eq('id', existing.id);
      error = result.error;
    } else {
      const result = await supabase
        .from('visa_info')
        .insert({ content });
      error = result.error;
    }

    setSaving(false);
    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Информация обновлена" });
    }
  };

  if (loading) {
    return (
      <AdminLayout currentPage="visa">
        <div className="text-center">Загрузка...</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout currentPage="visa">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Визы</h1>
          <p className="text-muted-foreground">Редактирование информации о визах</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Информация о визе</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Общее описание услуги</Label>
              <Textarea
                placeholder="Описание процесса получения визы"
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>
            
            <div>
              <Label>Инструкция и чек-лист документов</Label>
              <div className="border-2 border-dashed rounded-lg p-6 text-center">
                <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground mb-2">
                  Загрузите файл инструкции
                </p>
                <Input type="file" className="hidden" id="visa-file" />
                <Button variant="outline" size="sm" asChild>
                  <label htmlFor="visa-file">Выбрать файл</label>
                </Button>
              </div>
              <div className="mt-2 flex items-center space-x-2 text-sm text-muted-foreground">
                <FileText className="h-4 w-4" />
                <span>Файлы будут доступны после загрузки в Supabase Storage</span>
              </div>
            </div>

            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Сохранение..." : "Сохранить изменения"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Заявки на визу через визовый центр</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Студент</TableHead>
                  <TableHead>Контакты</TableHead>
                  <TableHead>Город</TableHead>
                  <TableHead>Предпочитаемая дата</TableHead>
                  <TableHead>Статус</TableHead>
                  <TableHead>Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visaRequests.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">Заявок пока нет</TableCell>
                  </TableRow>
                ) : (
                  visaRequests.map((req) => (
                    <TableRow key={req.id}>
                      <TableCell>
                        <p className="font-medium">{req.student?.full_name || 'Не указано'}</p>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm space-y-1">
                          <p>{req.student?.email}</p>
                          <p>{req.student?.phone}</p>
                        </div>
                      </TableCell>
                      <TableCell>{req.city}</TableCell>
                      <TableCell>{req.preferred_date}</TableCell>
                      <TableCell>
                        <Badge variant={req.status === 'pending' ? 'secondary' : 'default'}>
                          {req.status === 'pending' ? 'Ожидает' : req.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline">
                          <MessageSquare className="h-4 w-4 mr-2" />
                          Связаться
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
