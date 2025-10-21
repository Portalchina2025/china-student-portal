import { useState } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAdminViewMode } from "@/hooks/useAdminViewMode";
import { Users } from "lucide-react";

export default function PartnershipApplication() {
  const { toast } = useToast();
  const adminViewMode = useAdminViewMode();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    telegram: "",
    phone: "",
    friend_telegram: "",
    friend_phone: ""
  });

  const handleSubmit = async () => {
    if (!formData.telegram || !formData.phone || !formData.friend_telegram || !formData.friend_phone) {
      toast({ title: "Ошибка", description: "Заполните все поля", variant: "destructive" });
      return;
    }

    setLoading(true);
    const { error } = await supabase.from('partnership_requests').insert(formData);

    setLoading(false);
    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Заявка отправлена" });
      setFormData({
        telegram: "",
        phone: "",
        friend_telegram: "",
        friend_phone: ""
      });
    }
  };

  return (
    <Layout adminViewMode={adminViewMode || undefined}>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Приведи друга</h1>
          <p className="text-muted-foreground">
            Порекомендуйте наши услуги другу и получите вознаграждение
          </p>
        </div>

        {/* Application Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-accent" />
              <span>Заявка</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Your Contacts */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Ваши контакты</h3>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="telegram" className="text-sm font-medium">Telegram *</Label>
                  <Input
                    id="telegram"
                    placeholder="@username"
                    value={formData.telegram}
                    onChange={(e) => setFormData({...formData, telegram: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm font-medium">Телефон *</Label>
                  <Input
                    id="phone"
                    placeholder="+7 (999) 123-45-67"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
              </div>
            </div>

            {/* Friend Contact Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Контактная информация друга</h3>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="friend_telegram" className="text-sm font-medium">Telegram друга *</Label>
                  <Input
                    id="friend_telegram"
                    placeholder="@username"
                    value={formData.friend_telegram}
                    onChange={(e) => setFormData({...formData, friend_telegram: e.target.value})}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="friend_phone" className="text-sm font-medium">Телефон друга *</Label>
                  <Input
                    id="friend_phone"
                    placeholder="+7 (999) 123-45-67"
                    value={formData.friend_phone}
                    onChange={(e) => setFormData({...formData, friend_phone: e.target.value})}
                  />
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-4">
              <Button
                className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading ? "Отправка..." : "Отправить"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}