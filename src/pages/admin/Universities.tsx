import { useState } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Search, Edit, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";

export default function Universities() {
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <AdminLayout currentPage="universities">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Университеты</h1>
            <p className="text-muted-foreground">Управление базой университетов</p>
          </div>
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Добавить университет
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Новый университет</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Название университета</Label>
                  <Input placeholder="Введите название" />
                </div>
                <div>
                  <Label>Описание</Label>
                  <Textarea placeholder="Описание университета" rows={3} />
                </div>
                <div>
                  <Label>Страна</Label>
                  <Input defaultValue="Китай" />
                </div>
                <div className="space-y-2">
                  <Label>Общежитие</Label>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="has-dorm" defaultChecked />
                    <label htmlFor="has-dorm" className="text-sm">
                      Есть общежитие
                    </label>
                  </div>
                  <div className="ml-6 space-y-2">
                    <div className="flex items-center space-x-2">
                      <Checkbox id="2-bed" />
                      <label htmlFor="2-bed" className="text-sm">2-местное</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="3-bed" />
                      <label htmlFor="3-bed" className="text-sm">3-местное</label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Checkbox id="4-bed" />
                      <label htmlFor="4-bed" className="text-sm">4-местное</label>
                    </div>
                  </div>
                </div>
                <Button className="w-full">Создать университет</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск университетов..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="grid gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle>Пекинский университет</CardTitle>
                    <p className="text-sm text-muted-foreground mt-1">Китай</p>
                  </div>
                  <div className="flex space-x-2">
                    <Button variant="ghost" size="sm">
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-3">
                  Один из ведущих университетов Китая с богатой историей и высоким уровнем образования.
                </p>
                <div className="flex items-center space-x-4 text-sm">
                  <span className="text-muted-foreground">Общежитие:</span>
                  <span>2-местное, 3-местное, 4-местное</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
}
