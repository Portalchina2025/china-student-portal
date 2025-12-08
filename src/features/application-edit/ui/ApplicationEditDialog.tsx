import { useEffect,useState } from "react";
import {
  Banknote,
  FileText,
  Trash2,
  University,
  Upload,
  User,
} from "lucide-react";

import { supabase } from "@shared/api/supabase/client";
import { useToast } from "@shared/hooks/use-toast";
import { getApplicationStatusInfo, getProgressByStatus } from "@shared/lib/applicationStatus";
import { getErrorMessage } from '@shared/lib/error';
import { EDIT_DIALOG_STYLES } from "@shared/styles/editDialogStyles";
import { formatFullName, StudentProfile } from "@shared/types";
import { Badge } from "@shared/ui/badge";
import { Button } from "@shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@shared/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@shared/ui/dialog";
import { Input } from "@shared/ui/input";
import { Label } from "@shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@shared/ui/select";
import { useDocuments } from "@entities/document";

interface ApplicationData {
  id: string;
  status: string;
  progress: number;
  notes?: string | null;
  student_id: string;
  university_id: string;
  profiles?: StudentProfile | null;
  universities?: { name_en?: string } | null;
}

interface ApplicationEditDialogProps {
  application: ApplicationData | null;
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onDelete?: (id: string) => void;
}

export function ApplicationEditDialog({
  application,
  open,
  onClose,
  onSuccess,
  onDelete,
}: ApplicationEditDialogProps) {
  const { toast } = useToast();
  const [editedApplication, setEditedApplication] = useState(application);
  const [selectedInvitationFiles, setSelectedInvitationFiles] = useState<File[]>([]);
  const [uploadedInvitationFiles, setUploadedInvitationFiles] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ current: 0, total: 0 });

  const { uploadDocument, documents, fetchDocuments, deleteDocument } = useDocuments(application?.student_id);

  // Update when application changes
  useEffect(() => {
    setEditedApplication(application);
  }, [application]);

  // Load documents when dialog opens
  useEffect(() => {
    if (application?.student_id && open) {
      fetchDocuments();
    }
  }, [application?.student_id, open]);

  // Update uploaded invitation files list
  useEffect(() => {
    const invitationDocs = documents.filter(doc => doc.document_type === 'invitation');
    setUploadedInvitationFiles(invitationDocs.map(doc => doc.name));
  }, [documents]);

  const handleSelectInvitationFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setSelectedInvitationFiles(files);
  };

  const handleUploadInvitationFiles = async () => {
    if (selectedInvitationFiles.length === 0) {
      toast({ title: "Ошибка", description: "Выберите файлы", variant: "destructive" });
      return;
    }

    if (!editedApplication?.student_id) {
      toast({ title: "Ошибка", description: "Не указан студент", variant: "destructive" });
      return;
    }

    setIsUploading(true);
    setUploadProgress({ current: 0, total: selectedInvitationFiles.length });

    try {
      for (let i = 0; i < selectedInvitationFiles.length; i++) {
        const file = selectedInvitationFiles[i];
        await uploadDocument(file, 'invitation', file.name);
        setUploadProgress({ current: i + 1, total: selectedInvitationFiles.length });
      }

      toast({
        variant: "success",
        title: "Успешно", description: `Загружено файлов: ${selectedInvitationFiles.length}` });
      setSelectedInvitationFiles([]);
      setUploadProgress({ current: 0, total: 0 });
      await fetchDocuments();
    } catch (error) {
      toast({ title: "Ошибка", description: "Не удалось загрузить файлы", variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveInvitationFile = async (fileName: string) => {
    const doc = documents.find(d => d.document_type === 'invitation' && d.name === fileName);
    if (!doc) return;

    try {
      await deleteDocument(doc.id, doc.s3_key, false);
    } catch (error) {
      // Error already handled in deleteDocument
    }
  };

  const handleUpdate = async () => {
    try {
      const { error } = await supabase
        .from('applications')
        .update({
          program: editedApplication.program,
          status: editedApplication.status,
          university_expenses: editedApplication.university_expenses,
          manager_comment: editedApplication.manager_comment,
        })
        .eq('id', editedApplication.id);

      if (error) throw error;

      toast({
        variant: "success",
        title: "Успешно", description: "Заявка обновлена" });
      onSuccess();
      onClose();
    } catch (error) {
      toast({ title: "Ошибка", description: getErrorMessage(error), variant: "destructive" });
    }
  };

  const handleDeleteClick = () => {
    const confirmText = `Удалить заявку студента ${formatFullName(editedApplication.profile)} в ${editedApplication.university?.name_en}?`;
    if (window.confirm(confirmText)) {
      onDelete?.(editedApplication.id);
      onClose();
    }
  };

  if (!editedApplication) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
        <DialogHeader>
          <DialogTitle>Редактирование заявки</DialogTitle>
        </DialogHeader>

        {/* Прокручиваемая область с контентом */}
        <div className={EDIT_DIALOG_STYLES.scrollableArea}>

          {/* КАРТОЧКА 1: Основная информация */}
          <Card className={EDIT_DIALOG_STYLES.card}>
            <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
              <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                <FileText className={EDIT_DIALOG_STYLES.icon} />
                <span>Основная информация</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>

                {/* Левая колонка */}
                <div className={EDIT_DIALOG_STYLES.verticalStack}>
                  {/* Студент (только для отображения) */}
                  <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                    <Label className={EDIT_DIALOG_STYLES.label}>Студент</Label>
                    <div className="relative">
                      <User className={EDIT_DIALOG_STYLES.inputIcon} />
                      <Input
                        value={formatFullName(editedApplication.profile)}
                        readOnly
                        className={EDIT_DIALOG_STYLES.inputWithIcon}
                      />
                    </div>
                  </div>

                  {/* Направление обучения */}
                  <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                    <Label className={EDIT_DIALOG_STYLES.label}>Направление обучения</Label>
                    <Input
                      placeholder="Название программы"
                      value={editedApplication.program || ''}
                      onChange={(e) => setEditedApplication({...editedApplication, program: e.target.value})}
                      className={EDIT_DIALOG_STYLES.input}
                    />
                  </div>
                </div>

                {/* Правая колонка */}
                <div className={EDIT_DIALOG_STYLES.verticalStack}>
                  {/* Университет (только для отображения) */}
                  <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                    <Label className={EDIT_DIALOG_STYLES.label}>Университет</Label>
                    <div className="relative">
                      <University className={EDIT_DIALOG_STYLES.inputIcon} />
                      <Input
                        value={editedApplication.university?.name_en || 'Не указано'}
                        readOnly
                        className={EDIT_DIALOG_STYLES.inputWithIcon}
                      />
                    </div>
                  </div>

                  {/* Статус */}
                  <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                    <Label className={EDIT_DIALOG_STYLES.label}>Статус</Label>
                    <Select
                      value={editedApplication.status}
                      onValueChange={(v) => setEditedApplication({...editedApplication, status: v})}
                    >
                      <SelectTrigger className={EDIT_DIALOG_STYLES.input}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">На рассмотрении</SelectItem>
                        <SelectItem value="documents_requested">Запрос доп. документов</SelectItem>
                        <SelectItem value="documents_accepted">Документы приняты</SelectItem>
                        <SelectItem value="preliminary_admission">Предварительное зачисление</SelectItem>
                        <SelectItem value="invitation_received">Приглашение получено</SelectItem>
                        <SelectItem value="rejected">Заявка отклонена</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Загрузка приглашения - на всю ширину */}
              {editedApplication.status === 'invitation_received' && (
                <div className={EDIT_DIALOG_STYLES.fieldWrapper + " mt-4 pt-4 border-t"}>
                  <Label className={EDIT_DIALOG_STYLES.label}>Файлы приглашения (обязательно)</Label>

                  {/* Выбор файлов */}
                  <Input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    multiple
                    className={EDIT_DIALOG_STYLES.input}
                    onChange={handleSelectInvitationFiles}
                    disabled={isUploading}
                  />

                  {/* Список выбранных файлов (еще не загружены) */}
                  {selectedInvitationFiles.length > 0 && (
                    <div className="mt-3 space-y-2">
                      <Label className="text-xs text-muted-foreground">Выбрано файлов:</Label>
                      {selectedInvitationFiles.map((file, idx) => (
                        <p key={idx} className="text-sm text-muted-foreground">
                          {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
                        </p>
                      ))}
                      <p className="text-sm font-medium text-foreground mt-2">
                        Всего файлов: {selectedInvitationFiles.length}
                      </p>
                    </div>
                  )}

                  {/* Прогресс загрузки */}
                  {isUploading && uploadProgress.total > 0 && (
                    <div className="space-y-2 mt-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Загрузка файлов...</span>
                        <span className="font-medium">{uploadProgress.current} / {uploadProgress.total}</span>
                      </div>
                      <div className="w-full bg-secondary rounded-full h-2">
                        <div
                          className="bg-accent h-2 rounded-full transition-all duration-300"
                          style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Кнопка загрузки */}
                  <Button
                    type="button"
                    onClick={handleUploadInvitationFiles}
                    disabled={selectedInvitationFiles.length === 0 || isUploading}
                    className="w-full bg-primary hover:bg-primary/90 text-white mt-3"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    {isUploading
                      ? `Загрузка ${uploadProgress.current}/${uploadProgress.total}...`
                      : `Загрузить ${selectedInvitationFiles.length > 0 ? `(${selectedInvitationFiles.length})` : 'файлы'}`
                    }
                  </Button>

                  {/* Список загруженных файлов */}
                  {uploadedInvitationFiles.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <Label className="text-xs text-muted-foreground">Загруженные файлы:</Label>
                      {uploadedInvitationFiles.map((fileName, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-muted/30 rounded border">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{fileName}</span>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                            onClick={() => handleRemoveInvitationFile(fileName)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* КАРТОЧКА 2: Прогресс заявки */}
          <Card className={EDIT_DIALOG_STYLES.cardAccentBorder}>
            <CardContent className={EDIT_DIALOG_STYLES.progressContainer}>
              <div className={EDIT_DIALOG_STYLES.progressText}>
                <div className="flex items-center gap-2">
                  <span className="text-2xl" role="img" aria-label="status">
                    {getApplicationStatusInfo(editedApplication.status).emoji}
                  </span>
                  <div>
                    <span className={EDIT_DIALOG_STYLES.progressLabel}>
                      {getApplicationStatusInfo(editedApplication.status).label}
                    </span>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Прогресс оформления заявки
                    </p>
                  </div>
                </div>
                <span className={EDIT_DIALOG_STYLES.progressValue}>
                  {getProgressByStatus(editedApplication.status)}%
                </span>
              </div>
              <div className={EDIT_DIALOG_STYLES.progressBg}>
                <div
                  className={EDIT_DIALOG_STYLES.progressFill}
                  style={{ width: `${getProgressByStatus(editedApplication.status)}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* КАРТОЧКА 3: Расходы и комментарий */}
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
                  <textarea
                    placeholder="Информация о расходах на обучение..."
                    value={editedApplication.university_expenses || ''}
                    onChange={(e) => setEditedApplication({...editedApplication, university_expenses: e.target.value})}
                    className={EDIT_DIALOG_STYLES.textarea}
                  />
                </div>

                {/* Правая колонка - Комментарий */}
                <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                  <Label className={EDIT_DIALOG_STYLES.label}>Комментарий (виден всем)</Label>
                  <textarea
                    placeholder="Добавить комментарий к заявке..."
                    value={editedApplication.manager_comment || ''}
                    onChange={(e) => setEditedApplication({...editedApplication, manager_comment: e.target.value})}
                    className={EDIT_DIALOG_STYLES.textarea}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Кнопки действий */}
        <div className={EDIT_DIALOG_STYLES.actionButtons}>
          <Button
            onClick={handleUpdate}
            className={EDIT_DIALOG_STYLES.primaryButton}
          >
            Сохранить изменения
          </Button>
          {onDelete && (
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDeleteClick}
              title="Удалить заявку"
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
