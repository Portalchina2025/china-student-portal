import { useState } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Car } from "lucide-react";

export default function Transfer() {
  const [comment, setComment] = useState("");

  return (
    <Layout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
            <Car className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-bold">Трансфер</h1>
            <p className="text-muted-foreground">Заказ трансфера до университета</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Заявка на трансфер</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-muted/50 rounded-lg p-4">
              <p className="text-sm">
                Мы организуем комфортный трансфер от аэропорта до вашего университета. 
                Наш водитель встретит вас с табличкой и поможет с багажом.
              </p>
            </div>

            <div>
              <Label>Комментарий</Label>
              <Textarea
                placeholder="Укажите дату прилета, номер рейса и другую важную информацию"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={5}
              />
            </div>

            <Button className="w-full">Отправить заявку</Button>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
