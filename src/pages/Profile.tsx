import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { Calendar, Check, Eye, FileText, Mail, MapPin, Phone, Upload, User } from "lucide-react";

import { REQUIRED_DOCUMENTS } from "@shared/const";
import { Badge } from "@shared/ui/badge";
import { Button } from "@shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@shared/ui/card";
import { Input } from "@shared/ui/input";
import { Label } from "@shared/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@shared/ui/popover";
import { Textarea } from "@shared/ui/textarea";
import { useDocuments } from "@entities/document";
import { useProfile } from "@entities/profile";
import { useAuth } from "@entities/session";
import { useAdminViewMode } from "@features/admin-view";

export default function Profile() {
  const { user } = useAuth();
  const { studentId } = useParams(); // Для админа, который просматривает профиль студента
  const adminViewMode = useAdminViewMode();
  const effectiveUserId = studentId || user?.id; // Используем studentId если админ, иначе текущего user

  const { profile, loading: profileLoading } = useProfile(effectiveUserId);
  const { documents, loading: documentsLoading, fetchDocuments, downloadDocument } = useDocuments(effectiveUserId);

  useEffect(() => {
    if (effectiveUserId) {
      fetchDocuments();
    }
  }, [effectiveUserId]);

  if (profileLoading) {
    return (
      
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Загрузка профиля...</p>
          </div>
        </div>
      
    );
  }

  if (!profile) {
    return (
      
        <div className="text-center py-12">
          <p className="text-muted-foreground">Профиль не найден</p>
        </div>
      
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU');
  };

  const calculateProgress = () => {
    const requiredTypes = REQUIRED_DOCUMENTS.filter(doc => doc.type !== 'other');
    const uploadedTypes = new Set(
      documents
        .filter(doc => doc.document_type !== 'other')
        .map(doc => doc.document_type)
    );

    const completed = requiredTypes.filter(req => uploadedTypes.has(req.type)).length;
    return Math.round((completed / requiredTypes.length) * 100);
  };

  return (
    
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-foreground">Профиль абитуриента</h1>
            <p className="text-muted-foreground mt-1">Личная информация и статус заявки</p>
          </div>
        </div>

        {/* Personal Information */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2">
              <User className="h-5 w-5 text-accent" />
              <span>Личные данные</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              {/* Left Column - ФИО */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="lastName" className="text-sm font-medium">Фамилия</Label>
                  <Input
                    id="lastName"
                    value={profile.last_name}
                    readOnly
                    className="bg-muted/50"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="firstName" className="text-sm font-medium">Имя</Label>
                  <Input
                    id="firstName"
                    value={profile.first_name}
                    readOnly
                    className="bg-muted/50"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="middleName" className="text-sm font-medium">Отчество</Label>
                  <Input
                    id="middleName"
                    value={profile.middle_name || 'Не указано'}
                    readOnly
                    className="bg-muted/50"
                  />
                </div>
              </div>

              {/* Right Column - Контакты */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">Электронная почта</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="email"
                      value={profile.email}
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
                      value={profile.phone || 'Не указан'}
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
                        value={profile.city || 'Не указан'}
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
                        value={profile.birth_date ? formatDate(profile.birth_date) : 'Не указана'}
                        readOnly
                        className="pl-10 bg-muted/50"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Progress Card */}
        <Card className="border-l-4 border-l-accent">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Прогресс оформления</span>
              <span className="text-sm text-muted-foreground">{calculateProgress()}%</span>
            </div>
            <div className="w-full bg-secondary rounded-full h-2">
              <div
                className="bg-accent h-2 rounded-full transition-all duration-300"
                style={{ width: `${calculateProgress()}%` }}
              />
            </div>
          </CardContent>
        </Card>

        {/* Required Documents */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center space-x-2">
              <FileText className="h-5 w-5 text-accent" />
              <span>Необходимые документы</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              {REQUIRED_DOCUMENTS.map((doc, index) => {
                const docsByType = documents.filter(d => d.document_type === doc.type);
                const hasDocuments = docsByType.length > 0;

                return (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 rounded-lg border bg-card/50 hover:bg-card transition-colors"
                  >
                    <div className="flex items-center space-x-3 flex-1 min-w-0">
                      <div className="flex-shrink-0">
                        {hasDocuments ? (
                          <div className="w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center">
                            <Check className="h-4 w-4 text-green-600" />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-xs font-medium">
                            {index + 1}
                          </div>
                        )}
                      </div>
                      <span className="text-sm truncate">{doc.label}</span>
                    </div>
                    {hasDocuments && (
                      <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                        {/* Eye button - view documents */}
                        {docsByType.length === 1 ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0"
                            onClick={() => downloadDocument(docsByType[0])}
                            title={`Просмотр ${docsByType[0].name}`}
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                        ) : (
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 p-0"
                                title="Выбрать документ для просмотра"
                              >
                                <Eye className="h-3 w-3" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent
                              align="start"
                              side="top"
                              className="w-auto min-w-48 max-w-sm p-2"
                            >
                              <div className="space-y-1">
                                <p className="text-xs font-medium text-muted-foreground px-2 py-1">
                                  Выберите документ:
                                </p>
                                {docsByType.map((document) => (
                                  <button
                                    key={document.id}
                                    onClick={() => downloadDocument(document)}
                                    className="w-full flex items-center px-2 py-1.5 text-xs rounded hover:bg-accent hover:text-accent-foreground cursor-pointer"
                                  >
                                    <Eye className="h-3 w-3 mr-2 flex-shrink-0" />
                                    <span className="truncate">{document.name}</span>
                                  </button>
                                ))}
                              </div>
                            </PopoverContent>
                          </Popover>
                        )}
                        {doc.multiple && docsByType.length > 1 && (
                          <Badge variant="secondary" className="text-xs px-1.5 py-0">
                            {docsByType.length}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-6 p-4 bg-accent/10 rounded-lg border border-accent/20">
              <div className="flex items-start space-x-3">
                <Upload className="h-5 w-5 text-accent mt-0.5" />
                <div>
                  <h4 className="font-medium text-accent">Загрузка документов</h4>
                  <p className="text-sm text-muted-foreground mt-1">
                    Документы загружает специалист отдела сопровождения.
                    При возникновении вопросов обратитесь к вашему менеджеру.
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    
  );
}