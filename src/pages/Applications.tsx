import { useState, useEffect, useRef } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  FileText,
  University,
  Download,
  Banknote,
  ChevronUp,
  ChevronDown
} from "lucide-react";
import { useApplications } from "@/hooks/useApplications";
import { useParams } from "react-router-dom";
import { useAdminViewMode } from "@/hooks/useAdminViewMode";
import { getApplicationStatusInfo, getProgressByStatus } from "@/lib/applicationStatus";
import { EDIT_DIALOG_STYLES } from "@/styles/editDialogStyles";
import { useDocuments } from "@/hooks/useDocuments";
import { useAuth } from "@/hooks/useAuth";

export default function Applications() {
  const { user } = useAuth();
  const { studentId } = useParams(); // Для админа, который просматривает заявки студента
  const effectiveUserId = studentId || user?.id;
  const { applications, loading } = useApplications(studentId);
  const adminViewMode = useAdminViewMode();
  const { documents, fetchDocuments, downloadDocument } = useDocuments(effectiveUserId);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const [sortBy, setSortBy] = useState<"status" | null>(null);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  useEffect(() => {
    if (effectiveUserId) {
      fetchDocuments();
    }
  }, [effectiveUserId]);

  const handleSortClick = () => {
    if (!sortBy) {
      setSortBy("status");
      setSortOrder("asc");
    } else if (sortOrder === "asc") {
      setSortOrder("desc");
    } else {
      setSortBy(null);
      setSortOrder("asc");
    }
  };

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

  if (loading) {
    return (
      <Layout adminViewMode={adminViewMode || undefined}>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Загрузка заявок...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout adminViewMode={adminViewMode || undefined}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Заявки в университеты</h1>
            <p className="text-muted-foreground mt-1">Отслеживание статуса ваших заявок</p>
          </div>
          <Badge variant="outline" className="px-3 py-1">
            Всего заявок: {applications.length}
          </Badge>
        </div>

        {applications.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <University className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">У вас пока нет заявок в университеты</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Заголовки колонок */}
            <div className="grid grid-cols-[2fr,3fr,2fr,auto] gap-6 px-6 py-3 bg-white rounded-lg text-xs font-bold text-foreground uppercase border items-center">
              <div>Университет</div>
              <div>Направление обучения</div>
              <button
                onClick={handleSortClick}
                className="flex items-center gap-1 hover:text-accent transition-colors cursor-pointer text-left"
              >
                Статус
                <div className="w-3 h-3">
                  {sortBy === "status" ? (
                    sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronUp className="h-3 w-3 opacity-30" />
                  )}
                </div>
              </button>
              <div className="w-28"></div>
            </div>

            {/* Applications List */}
            <div className="space-y-3">
              {applications
                .sort((a, b) => {
                  const progressA = getProgressByStatus(a.status);
                  const progressB = getProgressByStatus(b.status);

                  // Если включена сортировка по статусу
                  if (sortBy === "status") {
                    // Сортируем по прогрессу
                    let compareResult = progressA - progressB;

                    // При одинаковом прогрессе (100%): invitation_received выше rejected
                    if (progressA === progressB && progressA === 100) {
                      if (a.status === 'invitation_received' && b.status === 'rejected') {
                        compareResult = -1;
                      } else if (a.status === 'rejected' && b.status === 'invitation_received') {
                        compareResult = 1;
                      }
                    }

                    return sortOrder === "asc" ? compareResult : -compareResult;
                  }

                  // Сортировка по умолчанию: от новых к старым (по дате создания)
                  const dateA = new Date(a.created_at).getTime();
                  const dateB = new Date(b.created_at).getTime();
                  return dateB - dateA; // От новых к старым
                })
                .map((app) => {
                const statusInfo = getApplicationStatusInfo(app.status);
                const progress = getProgressByStatus(app.status);

                return (
                  <Card key={app.id} className="shadow-sm hover:shadow-md transition-shadow">
                    <CardContent className="p-4">
                      {/* Адаптивная grid-структура */}
                      <div className="grid grid-cols-[2fr,3fr,2fr,auto] gap-6 items-center">
                        {/* Университет - 2fr */}
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-8 h-8 bg-accent/10 rounded-full flex items-center justify-center flex-shrink-0">
                            <University className="h-4 w-4 text-accent" />
                          </div>
                          <span className="text-sm font-medium break-words" title={app.university?.name_en}>
                            {app.university?.name_en || 'Университет'}
                          </span>
                        </div>

                        {/* Направление обучения - 3fr (больше места) */}
                        <div className="min-w-0">
                          <span className="text-sm text-muted-foreground break-words" title={app.program}>
                            {app.program}
                          </span>
                        </div>

                        {/* Статус с прогресс-баром - 2fr */}
                        <div className="flex flex-col gap-3 min-w-0">
                          {/* Прогресс-бар */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-medium truncate">{statusInfo.label}</span>
                              <span className="text-xs font-medium text-muted-foreground ml-2">{progress}%</span>
                            </div>
                            <div className="w-full bg-secondary rounded-full h-1.5">
                              <div
                                className="bg-accent h-1.5 rounded-full transition-all duration-300"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                          </div>

                          {/* Кнопка "Скачать" - только для статуса invitation_received */}
                          {app.status === 'invitation_received' && (() => {
                            const invitationDocs = documents.filter(doc => doc.document_type === 'invitation');

                            if (invitationDocs.length === 0) {
                              return null;
                            }

                            if (invitationDocs.length === 1) {
                              return (
                                <div className="flex justify-center">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="bg-green-500 hover:bg-green-600 text-white border-green-500 h-7 px-2 text-xs"
                                    onClick={() => downloadDocument(invitationDocs[0])}
                                  >
                                    <Download className="h-3 w-3 mr-1" />
                                    Скачать
                                  </Button>
                                </div>
                              );
                            }

                            // Если файлов больше одного - показываем выпадающее меню
                            return (
                              <div className="flex justify-center">
                                <div className="relative" ref={(el) => (menuRefs.current[`invitation-${app.id}`] = el)}>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="bg-green-500 hover:bg-green-600 text-white border-green-500 h-7 px-2 text-xs"
                                    onClick={() => setOpenMenuId(openMenuId === `invitation-${app.id}` ? null : `invitation-${app.id}`)}
                                  >
                                    <Download className="h-3 w-3 mr-1" />
                                    Скачать
                                  </Button>
                                  {openMenuId === `invitation-${app.id}` && (
                                    <div className="absolute right-0 top-full mt-1 z-50 min-w-64 max-w-md rounded-md border bg-popover p-2 text-popover-foreground shadow-md">
                                      <div className="space-y-1">
                                        <p className="text-xs font-medium text-muted-foreground px-2 py-1">
                                          Выберите файл для скачивания:
                                        </p>
                                        {invitationDocs.map((document) => (
                                          <button
                                            key={document.id}
                                            onClick={() => {
                                              downloadDocument(document);
                                              setOpenMenuId(null);
                                            }}
                                            className="w-full flex items-center px-2 py-1.5 text-xs rounded hover:bg-accent hover:text-accent-foreground cursor-pointer"
                                          >
                                            <Download className="h-3 w-3 mr-2 flex-shrink-0" />
                                            <span className="truncate">{document.name}</span>
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })()}
                        </div>

                        {/* Кнопка "Детали" */}
                        <div className="flex items-center justify-center w-28">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="outline" size="sm" className="w-full">
                                <FileText className="h-3 w-3 mr-1" />
                                Детали
                              </Button>
                            </DialogTrigger>
                          <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
                            <DialogHeader>
                              <DialogTitle>
                                Детали заявки
                              </DialogTitle>
                            </DialogHeader>

                            <div className={EDIT_DIALOG_STYLES.scrollableArea}>
                              {/* Карточка: Дополнительная информация */}
                              <Card className={EDIT_DIALOG_STYLES.card}>
                                <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                                  <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                                    <Banknote className={EDIT_DIALOG_STYLES.icon} />
                                    <span>Дополнительная информация</span>
                                  </CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
                                    {/* Левая колонка - Расходы */}
                                    <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                                      <Label className={EDIT_DIALOG_STYLES.label}>Расходы на вуз</Label>
                                      <div className="p-3 bg-muted/50 rounded-md whitespace-pre-wrap min-h-[100px]">
                                        {app.university_expenses || 'Не указано'}
                                      </div>
                                    </div>

                                    {/* Правая колонка - Комментарий */}
                                    <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                                      <Label className={EDIT_DIALOG_STYLES.label}>Комментарий</Label>
                                      <div className="p-3 bg-muted/50 rounded-md whitespace-pre-wrap min-h-[100px]">
                                        {app.manager_comment || 'Не указано'}
                                      </div>
                                    </div>
                                  </div>
                                </CardContent>
                              </Card>
                            </div>
                          </DialogContent>
                        </Dialog>
                        </div>
                      </div>

                      {/* Дедлайн внизу */}
                      {app.deadline && (
                        <div className="text-sm text-muted-foreground mt-3 pt-3 border-t">
                          Дедлайн: {new Date(app.deadline).toLocaleDateString('ru-RU')}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </>
        )}
      </div>
    </Layout>
  );
}
