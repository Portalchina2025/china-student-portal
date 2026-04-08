import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Calendar, Check, Eye, FileText, Loader2, Mail, MapPin, Phone, Trash2, Upload, User } from "lucide-react";

import { REQUIRED_DOCUMENTS } from "@shared/const";
import { Badge } from "@shared/ui/badge";
import { Button } from "@shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@shared/ui/card";
import { Input } from "@shared/ui/input";
import { Label } from "@shared/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@shared/ui/popover";
import { useDocuments } from "@entities/document";
import { useProfile } from "@entities/profile";
import { useAuth } from "@entities/session";
import { useAdminViewMode } from "@features/admin-view";
import { DocumentUploadDialog } from "@features/document-upload";

export default function Profile() {
  const { user } = useAuth();
  const { studentId } = useParams();
  const adminViewMode = useAdminViewMode();
  const effectiveUserId = studentId || user?.id;

  const { profile, loading: profileLoading } = useProfile(effectiveUserId);
  const { documents, loading: documentsLoading, fetchDocuments, downloadDocument, uploadDocument, deleteDocument, uploading, uploadingType } = useDocuments(effectiveUserId);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const isStudentView = !studentId && !adminViewMode;
  const canEditDocuments = isStudentView || !!studentId;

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

  const handleFileUpload = async (file: File, docType: string) => {
    await uploadDocument(file, docType, file.name, true);
  };

  return (
    <>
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
                const knownTypes = REQUIRED_DOCUMENTS.map(d => d.type);
                const docsByType = doc.type === 'other'
                  ? documents.filter(d => !knownTypes.includes(d.document_type as typeof knownTypes[number]) || d.document_type === 'other')
                  : documents.filter(d => d.document_type === doc.type);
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
                    <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                      {hasDocuments && (
                        docsByType.length === 1 ? (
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
                            <PopoverContent align="start" side="top" className="w-auto min-w-48 max-w-sm p-2">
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
                        )
                      )}

                      {canEditDocuments && (
                        doc.type === 'other' ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-7 w-7 p-0"
                            onClick={() => setIsUploadDialogOpen(true)}
                            title={`Загрузить ${doc.label}`}
                          >
                            <Upload className="h-3 w-3" />
                          </Button>
                        ) : (
                          <>
                            <input
                              type="file"
                              ref={(el) => { fileInputRefs.current[doc.type] = el; }}
                              className="hidden"
                              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  await handleFileUpload(file, doc.type);
                                  e.target.value = '';
                                }
                              }}
                            />
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0"
                              disabled={uploadingType === doc.type}
                              onClick={() => fileInputRefs.current[doc.type]?.click()}
                              title={`Загрузить ${doc.label}`}
                            >
                              {uploadingType === doc.type ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
                            </Button>
                          </>
                        )
                      )}

                      {hasDocuments && doc.multiple && docsByType.length > 1 && (
                        <Badge variant="secondary" className="text-xs px-1.5 py-0">
                          {docsByType.length}
                        </Badge>
                      )}

                      {hasDocuments && canEditDocuments && docsByType.some(d => d.uploaded_by === effectiveUserId) && (
                        docsByType.length === 1 ? (
                          docsByType[0].uploaded_by === effectiveUserId && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                              onClick={() => {
                                if (confirm(`Удалить документ "${docsByType[0].name}"?`)) {
                                  deleteDocument(docsByType[0]);
                                }
                              }}
                              title="Удалить документ"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )
                        ) : (
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                                title="Выбрать документ для удаления"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent align="start" side="top" className="w-auto min-w-48 max-w-sm p-2">
                              <div className="space-y-1">
                                <p className="text-xs font-medium text-muted-foreground px-2 py-1">
                                  Выберите документ для удаления:
                                </p>
                                {docsByType
                                  .filter(d => d.uploaded_by === effectiveUserId)
                                  .map((document) => (
                                    <button
                                      key={document.id}
                                      onClick={() => {
                                        if (confirm(`Удалить документ "${document.name}"?`)) {
                                          deleteDocument(document);
                                        }
                                      }}
                                      className="w-full flex items-center px-2 py-1.5 text-xs rounded hover:bg-destructive/10 hover:text-destructive cursor-pointer"
                                    >
                                      <Trash2 className="h-3 w-3 mr-2 flex-shrink-0" />
                                      <span className="truncate">{document.name}</span>
                                    </button>
                                  ))}
                              </div>
                            </PopoverContent>
                          </Popover>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {canEditDocuments && (
        <DocumentUploadDialog
          open={isUploadDialogOpen}
          onOpenChange={setIsUploadDialogOpen}
          onUpload={(file, type, name) => uploadDocument(file, type, name, true)}
          uploading={uploading}
          preselectedType="other"
        />
      )}
    </>
  );
}