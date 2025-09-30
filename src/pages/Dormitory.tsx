import { useState } from "react";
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
import { Building2 } from "lucide-react";

export default function Dormitory() {
  const [selectedUniversity, setSelectedUniversity] = useState("");
  const [selectedRoomType, setSelectedRoomType] = useState("");
  const [comment, setComment] = useState("");

  return (
    <Layout>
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
                  <SelectItem value="peking">Пекинский университет</SelectItem>
                  <SelectItem value="tsinghua">Университет Цинхуа</SelectItem>
                  <SelectItem value="fudan">Университет Фудань</SelectItem>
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

            <Button className="w-full">Отправить заявку</Button>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
