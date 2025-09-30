import { useState, useEffect } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileText } from "lucide-react";

export default function CurrencyManagement() {
  const { toast } = useToast();
  const [content, setContent] = useState("");
  const [telegramContact, setTelegramContact] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCurrencyInfo();
  }, []);

  const fetchCurrencyInfo = async () => {
    const { data, error } = await supabase
      .from('currency_exchange_info')
      .select('*')
      .single();

    if (error && error.code !== 'PGRST116') {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else if (data) {
      setContent(data.content);
      setTelegramContact(data.telegram_contact || '');
    }
    setLoading(false);
  };

  const handleSave = async () => {
    setSaving(true);
    
    const { data: existing } = await supabase
      .from('currency_exchange_info')
      .select('id')
      .single();

    let error;
    if (existing) {
      const result = await supabase
        .from('currency_exchange_info')
        .update({ content, telegram_contact: telegramContact })
        .eq('id', existing.id);
      error = result.error;
    } else {
      const result = await supabase
        .from('currency_exchange_info')
        .insert({ content, telegram_contact: telegramContact });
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
      <AdminLayout currentPage="currency">
        <div className="text-center">Загрузка...</div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout currentPage="currency">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Обмен валюты</h1>
          <p className="text-muted-foreground">Редактирование информации об обмене валюты</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Информация об обмене</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Общее описание услуги</Label>
              <Textarea
                placeholder="Описание процесса обмена валюты"
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>
            
            <div>
              <Label>Инструкция про карты и способы оплаты</Label>
              <div className="border-2 border-dashed rounded-lg p-6 text-center">
                <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                <p className="text-sm text-muted-foreground mb-2">
                  Загрузите файл инструкции
                </p>
                <Input type="file" className="hidden" id="currency-file" />
                <Button variant="outline" size="sm" asChild>
                  <label htmlFor="currency-file">Выбрать файл</label>
                </Button>
              </div>
              <div className="mt-2 flex items-center space-x-2 text-sm text-muted-foreground">
                <FileText className="h-4 w-4" />
                <span>Файлы будут доступны после загрузки в Supabase Storage</span>
              </div>
            </div>

            <div>
              <Label>Telegram контакт обменника</Label>
              <Input 
                placeholder="@username" 
                value={telegramContact}
                onChange={(e) => setTelegramContact(e.target.value)}
              />
            </div>

            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Сохранение..." : "Сохранить изменения"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
