import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { User, Mail, Phone, MapPin, Calendar, FileText, Upload, Eye, Check } from "lucide-react";
import { useProfile } from "@/hooks/useProfile";
import { useAuth } from "@/hooks/useAuth";
import { useDocuments } from "@/hooks/useDocuments";
import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { useAdminViewMode } from "@/hooks/useAdminViewMode";

const requiredDocuments = [
  { type: 'passport', label: "Загран. паспорт", multiple: false },
  { type: 'certificate', label: "Аттестат", multiple: false },
  { type: 'study_reference', label: "Справка об обучении", multiple: false },
  { type: 'criminal_record', label: "Справка о несудимости", multiple: false },
  { type: 'photo', label: "Фотография 3х4", multiple: false },
  { type: 'medical', label: "Медицинская справка", multiple: false },
  { type: 'language_cert', label: "Сертификат о владении языком", multiple: false },
  { type: 'recommendation', label: "Рекомендательные письма", multiple: true },
  { type: 'motivation_letter', label: "Мотивационное письмо", multiple: false },
  { type: 'portfolio', label: "Портфолио", multiple: true }
];

export default function Profile() {
  const { user } = useAuth();
  const { studentId } = useParams(); // Для админа, который просматривает профиль студента
  const adminViewMode = useAdminViewMode();
  const effectiveUserId = studentId || user?.id; // Используем studentId если админ, иначе текущего user

  const { profile, loading: profileLoading } = useProfile(effectiveUserId);
  const { documents, loading: documentsLoading, fetchDocuments, downloadDocument } = useDocuments(effectiveUserId);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  useEffect(() => {
    if (effectiveUserId) {
      fetchDocuments();
    }
  }, [effectiveUserId]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (openMenuId && menuRefs.current[openMenuId]) {
        const menuElement = menuRefs.current[openMenuId];
        if (menuElement && !menuElement.contains(event.target as Node)) {
          setOpenMenuId(null);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [openMenuId]);

  if (profileLoading) {
    return (
      <Layout adminViewMode={adminViewMode || undefined}>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Загрузка профиля...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (!profile) {
    return (
      <Layout adminViewMode={adminViewMode || undefined}>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Профиль не найден</p>
        </div>
      </Layout>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ru-RU');
  };

  // Вычисляем прогресс на основе загруженных документов (без "other")
  const calculateProgress = () => {
    const requiredTypes = requiredDocuments.filter(doc => doc.type !== 'other');
    const uploadedTypes = new Set(
      documents
        .filter(doc => doc.document_type !== 'other')
        .map(doc => doc.document_type)
    );

    const completed = requiredTypes.filter(req => uploadedTypes.has(req.type)).length;
    return Math.round((completed / requiredTypes.length) * 100);
  };

  return (
    <Layout adminViewMode={adminViewMode || undefined}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Профиль абитуриента</h1>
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
              {requiredDocuments.map((doc, index) => {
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
                          <div className="relative" ref={(el) => (menuRefs.current[`${doc.type}-${index}`] = el)}>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0"
                              title="Выбрать документ для просмотра"
                              onClick={() => setOpenMenuId(openMenuId === `${doc.type}-${index}` ? null : `${doc.type}-${index}`)}
                            >
                              <Eye className="h-3 w-3" />
                            </Button>
                            {openMenuId === `${doc.type}-${index}` && (
                              <div className="absolute left-0 top-full mt-1 z-50 min-w-64 max-w-md rounded-md border bg-popover p-2 text-popover-foreground shadow-md">
                                <div className="space-y-1">
                                  <p className="text-xs font-medium text-muted-foreground px-2 py-1">
                                    Выберите документ:
                                  </p>
                                  {docsByType.map((document) => (
                                    <button
                                      key={document.id}
                                      onClick={() => {
                                        downloadDocument(document);
                                        setOpenMenuId(null);
                                      }}
                                      className="w-full flex items-center px-2 py-1.5 text-xs rounded hover:bg-accent hover:text-accent-foreground cursor-pointer"
                                    >
                                      <Eye className="h-3 w-3 mr-2 flex-shrink-0" />
                                      <span className="truncate">{document.name}</span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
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