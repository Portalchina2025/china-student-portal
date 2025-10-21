import { useState, useEffect } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function CurrencyManagement() {
  const { toast } = useToast();
  const [telegramContact, setTelegramContact] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchCurrencyInfo();
  }, []);

  const fetchCategories = async () => {
    const { data, error } = await supabase
      .from('file_categories')
      .select('*')
      .order('display_order');

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      setCategories(data || []);
    }
  };

  const fetchCurrencyInfo = async () => {
    const { data, error } = await supabase
      .from('currency_exchange_info')
      .select('*')
      .single();

    if (error && error.code !== 'PGRST116') {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else if (data) {
      setTelegramContact(data.telegram_contact || '');
      setSelectedCategoryId(data.file_category_id || '');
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
        .update({
          telegram_contact: telegramContact,
          file_category_id: selectedCategoryId || null
        })
        .eq('id', existing.id);
      error = result.error;
    } else {
      const result = await supabase
        .from('currency_exchange_info')
        .insert({
          telegram_contact: telegramContact,
          file_category_id: selectedCategoryId || null
        });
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
          <p className="text-muted-foreground">Настройки страницы обмена валюты</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Настройки</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Ссылка на Telegram обменника</Label>
              <Input
                placeholder="https://t.me/username"
                value={telegramContact}
                onChange={(e) => setTelegramContact(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Укажите полную ссылку на Telegram (например: https://t.me/username)
              </p>
            </div>

            <div>
              <Label>Категория файлов для "Полезные материалы"</Label>
              <Select
                value={selectedCategoryId}
                onValueChange={setSelectedCategoryId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Выберите категорию" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Файлы из этой категории будут отображаться в разделе "Полезные материалы" на странице обмена валюты
              </p>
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
