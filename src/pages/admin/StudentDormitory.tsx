import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Building2 } from "lucide-react";

export default function StudentDormitory() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [studentName, setStudentName] = useState("");
  const [universities, setUniversities] = useState<any[]>([]);
  const [selectedUniversity, setSelectedUniversity] = useState("");
  const [selectedRoomType, setSelectedRoomType] = useState("");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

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

  useEffect(() => {
    const fetchUniversities = async () => {
      const { data } = await supabase.from('universities').select('id, name');
      if (data) setUniversities(data);
    };
    fetchUniversities();
  }, []);

  const handleSubmit = async () => {
    if (!studentId) {
      toast({ title: "Ошибка", description: "ID студента не найден", variant: "destructive" });
      return;
    }
    
    if (!selectedUniversity || !selectedRoomType) {
      toast({ title: "Ошибка", description: "Заполните все поля", variant: "destructive" });
      return;
    }

    setLoading(true);
    const { error } = await supabase.from('dormitory_requests').insert({
      student_id: studentId,
      university_id: selectedUniversity,
      room_type: selectedRoomType,
      comment
    });

    setLoading(false);
    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Заявка на общежитие отправлена" });
      setSelectedUniversity("");
      setSelectedRoomType("");
      setComment("");
    }
  };

  return (
    <Layout
      currentPage="dormitory"
      adminViewMode={{
        studentName,
        onBackToAdmin: () => navigate('/admin/students')
      }}
    >
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
            <Building2 className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Общежитие</h1>
            <p className="text-muted-foreground">Выберите тип размещения</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Заявка на общежитие</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Университет</Label>
              <Select value={selectedUniversity} onValueChange={setSelectedUniversity}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите университет" />
                </SelectTrigger>
                <SelectContent>
                  {universities.map(uni => (
                    <SelectItem key={uni.id} value={uni.id}>{uni.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Тип комнаты</Label>
              <Select value={selectedRoomType} onValueChange={setSelectedRoomType}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите тип комнаты" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="2-bed">2-местное размещение</SelectItem>
                  <SelectItem value="3-bed">3-местное размещение</SelectItem>
                  <SelectItem value="4-bed">4-местное размещение</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Комментарий</Label>
              <Textarea
                placeholder="Дополнительные пожелания или информация"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
              />
            </div>

            <Button className="w-full" onClick={handleSubmit} disabled={loading}>
              {loading ? "Отправка..." : "Отправить заявку"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
