import AdminLayout from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Upload, FileText } from "lucide-react";

export default function VisaManagement() {
  return (
    <AdminLayout currentPage="visa">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Управление визами</h1>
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
                defaultValue="Процесс получения визы в Китай включает несколько этапов..."
              />
            </div>
            
            <div>
              <Label>Инструкция/чек-лист</Label>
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
                <span>visa-instruction.pdf</span>
              </div>
            </div>

            <Button>Сохранить изменения</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Заявки на визу через Визовый центр</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[1, 2].map((i) => (
                <div key={i} className="border rounded-lg p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium">Иван Петров</p>
                      <p className="text-sm text-muted-foreground">ivan@example.com</p>
                      <p className="text-xs text-muted-foreground mt-1">12.01.2025</p>
                    </div>
                    <Button variant="outline" size="sm">
                      Связаться
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
