import AdminLayout from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Upload, FileText } from "lucide-react";

export default function CurrencyManagement() {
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
                defaultValue="Мы предлагаем удобный сервис обмена валюты для студентов..."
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
                <span>payment-cards-guide.pdf</span>
              </div>
            </div>

            <div>
              <Label>Telegram контакт обменника</Label>
              <Input placeholder="@username" defaultValue="@currency_exchange_cn" />
            </div>

            <Button>Сохранить изменения</Button>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
