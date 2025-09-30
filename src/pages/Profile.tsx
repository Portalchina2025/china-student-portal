import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, Mail, Phone, MapPin, Calendar, FileText, CheckCircle, File, Download } from "lucide-react";

export default function Profile() {
  const studentData = {
    fullName: "Иван Петров",
    email: "ivan.petrov@example.com", 
    phone: "+7 (999) 123-45-67",
    city: "Москва",
    birthDate: "15.03.2005",
    comment: "Студент заинтересован в изучении международной экономики. Хорошие оценки по математике и английскому языку. Планирует поступление в университеты Пекина или Шанхая.",
    status: "Документы на проверке",
    progress: 65
  };

  const studentDocuments = [
    { id: 1, name: "Паспорт", type: "passport", uploadDate: "10.12.2024", size: "2.3 MB" },
    { id: 2, name: "Аттестат", type: "certificate", uploadDate: "10.12.2024", size: "1.8 MB" },
    { id: 3, name: "Фотография 3x4", type: "photo", uploadDate: "10.12.2024", size: "0.5 MB" },
    { id: 4, name: "Медицинская справка", type: "medical", uploadDate: "12.12.2024", size: "1.2 MB" },
  ];

  return (
    <Layout currentPage="profile">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Профиль абитуриента</h1>
            <p className="text-muted-foreground mt-1">Личная информация и статус заявки</p>
          </div>
          <Badge variant="secondary" className="px-3 py-1">
            <CheckCircle className="h-4 w-4 mr-1" />
            {studentData.status}
          </Badge>
        </div>

        {/* Progress Card */}
        <Card className="border-l-4 border-l-accent">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Прогресс оформления</span>
              <span className="text-sm text-muted-foreground">{studentData.progress}%</span>
            </div>
            <div className="w-full bg-secondary rounded-full h-2">
              <div 
                className="bg-accent h-2 rounded-full transition-all duration-300" 
                style={{ width: `${studentData.progress}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Personal Information */}
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center space-x-2">
                <User className="h-5 w-5 text-accent" />
                <span>Личные данные</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName" className="text-sm font-medium">ФИО</Label>
                <Input 
                  id="fullName" 
                  value={studentData.fullName} 
                  readOnly 
                  className="bg-muted/50"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">Электронная почта</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    id="email" 
                    value={studentData.email} 
                    readOnly 
                    className="pl-10 bg-muted/50"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-medium">Телефон</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input 
                    id="phone" 
                    value={studentData.phone} 
                    readOnly 
                    className="pl-10 bg-muted/50"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city" className="text-sm font-medium">Город</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input 
                      id="city" 
                      value={studentData.city} 
                      readOnly 
                      className="pl-10 bg-muted/50"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="birthDate" className="text-sm font-medium">Дата рождения</Label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input 
                      id="birthDate" 
                      value={studentData.birthDate} 
                      readOnly 
                      className="pl-10 bg-muted/50"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Comments */}
          <Card className="shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center space-x-2">
                <FileText className="h-5 w-5 text-accent" />
                <span>Комментарий менеджера</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea 
                value={studentData.comment}
                readOnly
                className="min-h-[200px] bg-muted/50 resize-none"
              />
              <div className="mt-4 text-xs text-muted-foreground">
                Последнее обновление: 15 декабря 2024
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Documents */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2">
              <File className="h-5 w-5 text-accent" />
              <span>Документы</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {studentDocuments.map((doc) => (
                <div 
                  key={doc.id}
                  className="flex items-center justify-between p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
                      <FileText className="h-5 w-5 text-accent" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{doc.name}</p>
                      <p className="text-xs text-muted-foreground">
                        Загружен {doc.uploadDate} • {doc.size}
                      </p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="hover:bg-accent/10">
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Actions */}
        <Card className="bg-gradient-to-r from-accent/10 to-primary/10 border-accent/20">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between space-y-4 md:space-y-0">
              <div>
                <h3 className="font-semibold text-foreground">Нужна помощь?</h3>
                <p className="text-sm text-muted-foreground">
                  Свяжитесь с вашим менеджером по любым вопросам
                </p>
              </div>
              <Button variant="outline" className="border-accent text-accent hover:bg-accent hover:text-accent-foreground">
                Связаться с менеджером
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}