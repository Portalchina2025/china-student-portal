import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Users, ExternalLink, MessageSquare } from "lucide-react";

export default function StudentPartner() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [studentName, setStudentName] = useState("");
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    telegram: "",
    instagram: "",
    tiktok: "",
    other_social: "",
    comment: "",
    full_name: "",
    phone: "",
    email: "",
    city: ""
  });

  useEffect(() => {
    const fetchStudent = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', studentId)
        .single();
      
      if (data) {
        setStudentName(data.full_name);
      }
    };
    
    if (studentId) {
      fetchStudent();
    }
  }, [studentId]);

  const handleSubmit = async () => {
    if (!formData.full_name || !formData.phone || !formData.email) {
      toast({ title: "Ошибка", description: "Заполните обязательные поля", variant: "destructive" });
      return;
    }

    setLoading(true);
    const { error } = await supabase.from('partnership_requests').insert(formData);

    setLoading(false);
    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Заявка на партнерство отправлена" });
      setFormData({
        telegram: "",
        instagram: "",
        tiktok: "",
        other_social: "",
        comment: "",
        full_name: "",
        phone: "",
        email: "",
        city: ""
      });
    }
  };

  return (
    <Layout
      currentPage="partner"
      adminViewMode={{
        studentName,
        onBackToAdmin: () => navigate('/admin/students')
      }}
    >
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Стать партнером</h1>
          <p className="text-muted-foreground">
            Присоединяйтесь к нашей партнерской программе и получайте вознаграждение за привлеченных студентов
          </p>
        </div>

        {/* Partnership Benefits */}
        <Card className="bg-gradient-to-r from-accent/10 to-primary/10 border-accent/20">
          <CardContent className="p-6">
            <h3 className="font-semibold text-accent mb-4">Преимущества партнерства</h3>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center mx-auto">
                  <Users className="h-6 w-6 text-accent" />
                </div>
                <h4 className="font-medium">Комиссия</h4>
                <p className="text-sm text-muted-foreground">Получайте до 15% с каждого привлеченного студента</p>
              </div>
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center mx-auto">
                  <ExternalLink className="h-6 w-6 text-accent" />
                </div>
                <h4 className="font-medium">Поддержка</h4>
                <p className="text-sm text-muted-foreground">Полная поддержка и обучение работе с клиентами</p>
              </div>
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-accent/20 rounded-full flex items-center justify-center mx-auto">
                  <MessageSquare className="h-6 w-6 text-accent" />
                </div>
                <h4 className="font-medium">Материалы</h4>
                <p className="text-sm text-muted-foreground">Готовые маркетинговые материалы и презентации</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Application Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-accent" />
              <span>Заявка на партнерство</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Social Media Links */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Ваши социальные сети</h3>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="telegram" className="text-sm font-medium">Telegram</Label>
                  <Input 
                    id="telegram" 
                    placeholder="@username или ссылка на канал"
                    value={formData.telegram}
                    onChange={(e) => setFormData({...formData, telegram: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="instagram" className="text-sm font-medium">Instagram</Label>
                  <Input 
                    id="instagram" 
                    placeholder="@username или ссылка на профиль"
                    value={formData.instagram}
                    onChange={(e) => setFormData({...formData, instagram: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="tiktok" className="text-sm font-medium">TikTok</Label>
                  <Input 
                    id="tiktok" 
                    placeholder="@username или ссылка на профиль"
                    value={formData.tiktok}
                    onChange={(e) => setFormData({...formData, tiktok: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="other" className="text-sm font-medium">Другие платформы</Label>
                  <Input 
                    id="other" 
                    placeholder="YouTube, VK и др."
                    value={formData.other_social}
                    onChange={(e) => setFormData({...formData, other_social: e.target.value})}
                  />
                </div>
              </div>
            </div>

            {/* Comment Section */}
            <div className="space-y-2">
              <Label htmlFor="comment" className="text-sm font-medium">
                Расскажите о себе и своих планах
              </Label>
              <Textarea 
                id="comment"
                placeholder="Опишите свой опыт, аудиторию, планы по привлечению студентов и мотивацию стать партнером..."
                className="min-h-[120px] resize-none"
                value={formData.comment}
                onChange={(e) => setFormData({...formData, comment: e.target.value})}
              />
            </div>

            {/* Contact Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Контактная информация</h3>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-medium">Полное имя</Label>
                  <Input 
                    id="name" 
                    placeholder="Ваше ФИО"
                    value={formData.full_name}
                    onChange={(e) => setFormData({...formData, full_name: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-sm font-medium">Телефон</Label>
                  <Input 
                    id="phone" 
                    placeholder="+7 (999) 123-45-67"
                    value={formData.phone}
                    onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">Email</Label>
                  <Input 
                    id="email" 
                    type="email"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="city" className="text-sm font-medium">Город</Label>
                  <Input 
                    id="city" 
                    placeholder="Ваш город"
                    value={formData.city}
                    onChange={(e) => setFormData({...formData, city: e.target.value})}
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
                {loading ? "Отправка..." : "Отправить заявку на партнерство"}
              </Button>
              <p className="text-xs text-muted-foreground text-center mt-2">
                После отправки заявки с вами свяжется наш менеджер в течение 24 часов
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Additional Information */}
        <Card className="border-primary/20">
          <CardContent className="p-6">
            <h3 className="font-semibold text-primary mb-3">Важная информация</h3>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>• Партнерская программа доступна для активных пользователей социальных сетей</p>
              <p>• Минимальная аудитория - 1000 подписчиков в любой из социальных сетей</p>
              <p>• Выплаты производятся ежемесячно при достижении суммы от 5000 рублей</p>
              <p>• Партнерский договор заключается на срок не менее 6 месяцев</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
