import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle,
  Clock,
  Download,
  Eye,
  ExternalLink,
  FileText,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Upload,
  User,
  XCircle,
} from 'lucide-react';

import { buildAdminStudentHomeworkLink } from '@shared/lib/homeworkLinks';
import { cn } from '@shared/lib/utils';
import { EDIT_DIALOG_STYLES } from '@shared/styles/editDialogStyles';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@shared/ui/dialog';
import { Input } from '@shared/ui/input';
import { Label } from '@shared/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@shared/ui/select';

import {
  getHomeworkStatusInfo,
  getHomeworkTimelineEventInfo,
  type HomeworkStatus,
  type SubmissionWithDetails,
  useAdminSubmission,
  useHomeworkTimeline,
} from '@entities/admission';

interface AdminSubmissionsReviewProps {
  submissions: SubmissionWithDetails[];
  statusFilter: string;
  selectedSubmissionId: string | null;
  onStatusFilterChange: (status: string) => void;
  onOpenSubmission: (submissionId: string) => void;
  onCloseSubmission: () => void;
  onReview: (payload: {
    id: string;
    status: 'approved' | 'needs_revision';
    comment?: string;
    emailContext?: {
      studentId: string;
      homeworkItemId: string;
      lessonId: string;
      lessonName: string;
      moduleName?: string | null;
    };
  }) => void | Promise<void>;
  onDownload: (bucket: string, key: string) => void;
  onView: (bucket: string, key: string) => void;
  onAdminUpload?: (studentId: string, homeworkItemId: string, file: File) => Promise<void>;
  onRefresh: () => void;
  isLoading?: boolean;
  isReviewing?: boolean;
  stats?: {
    total: number;
    pending_review: number;
    needs_revision: number;
    approved: number;
  };
}

type ReviewMode = 'review' | 'view' | 'reviseDecision';

const statusColors: Record<HomeworkStatus, string> = {
  not_uploaded: 'bg-gray-100 text-gray-800',
  pending_review: 'bg-orange-100 text-orange-800',
  needs_revision: 'bg-red-100 text-red-800',
  approved: 'bg-green-100 text-green-800',
};

const formatDate = (date: string | null): string => {
  if (!date) return '-';

  return new Date(date).toLocaleString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatFileSize = (bytes: number | null): string => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const getSubmissionActionLabel = (status: HomeworkStatus): string => {
  if (status === 'pending_review') {
    return 'Проверить';
  }

  return 'Открыть';
};

const getStatusSummary = (status: HomeworkStatus): string => {
  switch (status) {
    case 'pending_review':
      return 'Студент ожидает решение по текущей отправке.';
    case 'needs_revision':
      return 'Сейчас ход за студентом. Можно просмотреть контекст или изменить прошлое решение.';
    case 'approved':
      return 'Работа уже принята. При необходимости решение можно пересмотреть.';
    default:
      return 'Работа находится вне очереди проверки.';
  }
};

const getEmptyStateMessage = (statusFilter: string): string => {
  switch (statusFilter) {
    case 'pending_review':
      return 'В очереди на проверку сейчас нет работ.';
    case 'needs_revision':
      return 'Сейчас нет работ в статусе «На доработке».';
    case 'approved':
      return 'Сейчас нет работ в архиве утвержденных.';
    default:
      return 'Домашних заданий пока нет.';
  }
};

const HOMEWORK_STATUS_FILTER_CARDS = [
  {
    value: 'all',
    label: 'Всего',
    countKey: 'total',
    icon: FileText,
    borderClassName: 'border-l-slate-300',
    iconClassName: 'text-slate-400',
    countClassName: 'text-foreground',
    activeCardClassName:
      'border-slate-200 bg-slate-50 shadow-[0_12px_30px_-18px_rgba(15,23,42,0.35)]',
    activeRingClassName: 'ring-slate-300/70',
  },
  {
    value: 'pending_review',
    label: 'На проверке',
    countKey: 'pending_review',
    icon: Clock,
    borderClassName: 'border-l-orange-500',
    iconClassName: 'text-orange-400',
    countClassName: 'text-orange-600',
    activeCardClassName:
      'border-orange-200 bg-orange-50/80 shadow-[0_12px_30px_-18px_rgba(249,115,22,0.45)]',
    activeRingClassName: 'ring-orange-200',
  },
  {
    value: 'needs_revision',
    label: 'На доработке',
    countKey: 'needs_revision',
    icon: XCircle,
    borderClassName: 'border-l-red-500',
    iconClassName: 'text-red-400',
    countClassName: 'text-red-600',
    activeCardClassName:
      'border-red-200 bg-red-50/80 shadow-[0_12px_30px_-18px_rgba(239,68,68,0.42)]',
    activeRingClassName: 'ring-red-200',
  },
  {
    value: 'approved',
    label: 'Утверждено',
    countKey: 'approved',
    icon: CheckCircle,
    borderClassName: 'border-l-green-500',
    iconClassName: 'text-green-400',
    countClassName: 'text-green-600',
    activeCardClassName:
      'border-green-200 bg-green-50/80 shadow-[0_12px_30px_-18px_rgba(34,197,94,0.4)]',
    activeRingClassName: 'ring-green-200',
  },
] as const;

export function AdminSubmissionsReview({
  submissions,
  statusFilter,
  selectedSubmissionId,
  onStatusFilterChange,
  onOpenSubmission,
  onCloseSubmission,
  onReview,
  onDownload,
  onView,
  onAdminUpload,
  onRefresh,
  isLoading,
  isReviewing,
  stats,
}: AdminSubmissionsReviewProps) {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewMode, setReviewMode] = useState<ReviewMode>('review');
  const [adminUploading, setAdminUploading] = useState(false);
  const adminFileInputRef = useRef<HTMLInputElement>(null);

  const { data: selectedSubmissionFromQuery, isLoading: isSelectedSubmissionLoading } =
    useAdminSubmission(selectedSubmissionId);

  const selectedSubmission =
    selectedSubmissionFromQuery ||
    (selectedSubmissionId
      ? submissions.find((submission) => submission.id === selectedSubmissionId)
      : null) ||
    null;

  const { data: submissionTimeline = [] } = useHomeworkTimeline(
    selectedSubmission ? [selectedSubmission.id] : []
  );

  const filteredSubmissions = submissions.filter((submission) => {
    if (!searchQuery) return true;

    const query = searchQuery.toLowerCase();
    const studentName =
      `${submission.student?.first_name || ''} ${submission.student?.last_name || ''}`
        .trim()
        .toLowerCase();
    const lessonName = submission.homework_item?.lesson?.name?.toLowerCase() || '';
    const moduleName = submission.homework_item?.lesson?.module?.name?.toLowerCase() || '';
    const itemName = submission.homework_item?.name?.toLowerCase() || '';

    return (
      studentName.includes(query) ||
      lessonName.includes(query) ||
      moduleName.includes(query) ||
      itemName.includes(query)
    );
  });

  useEffect(() => {
    if (!selectedSubmission) {
      setReviewComment('');
      setReviewMode('review');
      return;
    }

    setReviewComment('');
    setReviewMode(selectedSubmission.status === 'pending_review' ? 'review' : 'view');
  }, [selectedSubmission]);

  const isDecisionMode =
    reviewMode === 'review' || reviewMode === 'reviseDecision';

  const handleReview = async (status: 'approved' | 'needs_revision') => {
    if (!selectedSubmission) return;

    const lesson = selectedSubmission.homework_item?.lesson;

    try {
      await onReview({
        id: selectedSubmission.id,
        status,
        comment: reviewComment,
        emailContext:
          selectedSubmission.student?.id &&
          selectedSubmission.homework_item_id &&
          lesson?.id &&
          lesson.name
            ? {
                studentId: selectedSubmission.student.id,
                homeworkItemId: selectedSubmission.homework_item_id,
                lessonId: lesson.id,
                lessonName: lesson.name,
                moduleName: lesson.module?.name,
              }
            : undefined,
      });
      if (statusFilter !== 'all') {
        onStatusFilterChange('all');
      } else {
        onCloseSubmission();
      }
      setReviewComment('');
    } catch {
      // Ошибка уже показана в мутации
    }
  };

  const openStudentCourse = (submission: SubmissionWithDetails) => {
    const studentId = submission.student?.id;
    const lessonId = submission.homework_item?.lesson?.id;
    const homeworkItemId = submission.homework_item_id;

    if (!studentId || !lessonId || !homeworkItemId) return;

    navigate(
      buildAdminStudentHomeworkLink({
        studentId,
        lessonId,
        homeworkItemId,
      })
    );
  };

  const formatActor = (firstName?: string | null, lastName?: string | null): string | null => {
    const fullName = [lastName, firstName].filter(Boolean).join(' ').trim();
    return fullName || null;
  };

  return (
    <div className="space-y-6">
      {stats && (
        <div className="grid grid-cols-4 gap-4">
          {HOMEWORK_STATUS_FILTER_CARDS.map((card) => {
            const Icon = card.icon;
            const isActive = statusFilter === card.value;
            const count = stats[card.countKey];

            return (
              <button
                key={card.value}
                type="button"
                onClick={() => onStatusFilterChange(card.value)}
                className="block w-full rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
              >
                <Card
                  className={cn(
                    'border border-border/70 border-l-4 p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-border hover:shadow-md',
                    card.borderClassName,
                    isActive && ['-translate-y-0.5 ring-1', card.activeCardClassName, card.activeRingClassName]
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p
                        className={cn(
                          'text-sm transition-colors',
                          isActive ? 'text-foreground' : 'text-muted-foreground'
                        )}
                      >
                        {card.label}
                      </p>
                      <p className={cn('text-2xl font-bold', card.countClassName)}>{count}</p>
                    </div>
                    <div
                      className={cn(
                        'flex h-11 w-11 items-center justify-center rounded-full transition-colors',
                        isActive ? 'bg-background/80' : 'bg-muted/40'
                      )}
                    >
                      <Icon className={cn('h-6 w-6', card.iconClassName)} />
                    </div>
                  </div>
                </Card>
              </button>
            );
          })}
        </div>
      )}

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Очередь проверки домашних заданий</CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isLoading || isReviewing}
            >
              <RefreshCw className={`h-4 w-4 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
              Обновить
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Поиск по студенту, уроку или модулю..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
              <SelectTrigger className="w-[220px]">
                <SelectValue placeholder="Статус" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все статусы</SelectItem>
                <SelectItem value="pending_review">На проверке</SelectItem>
                <SelectItem value="needs_revision">Ожидают студента</SelectItem>
                <SelectItem value="approved">Архив принятых</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">
              <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin" />
              <p>Загрузка...</p>
            </div>
          ) : filteredSubmissions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>{getEmptyStateMessage(statusFilter)}</p>
              {statusFilter !== 'all' && (
                <p className="text-xs mt-2">
                  Переключите статус справа, чтобы посмотреть остальные работы.
                </p>
              )}
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left p-3 text-sm font-medium">Студент</th>
                    <th className="text-left p-3 text-sm font-medium">Модуль / Урок</th>
                    <th className="text-left p-3 text-sm font-medium">Пункт ДЗ</th>
                    <th className="text-left p-3 text-sm font-medium">Файл</th>
                    <th className="text-left p-3 text-sm font-medium">Дата</th>
                    <th className="text-left p-3 text-sm font-medium">Статус</th>
                    <th className="text-center p-3 text-sm font-medium">Действия</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSubmissions.map((submission) => {
                    const lesson = submission.homework_item?.lesson;

                    return (
                      <tr key={submission.id} className="border-t hover:bg-muted/30">
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <User className="h-4 w-4 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">
                                {submission.student
                                  ? `${submission.student.last_name || ''} ${submission.student.first_name || ''}`.trim() || '—'
                                  : '—'}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {submission.student?.email || '—'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="p-3">
                          <p className="text-sm font-medium">
                            {lesson?.module?.name || '—'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {lesson?.name || '—'}
                          </p>
                        </td>
                        <td className="p-3">
                          <p className="text-sm">{submission.homework_item?.name || '—'}</p>
                        </td>
                        <td className="p-3">
                          {submission.file_name ? (
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2"
                                onClick={() =>
                                  submission.s3_bucket &&
                                  submission.s3_key &&
                                  onDownload(submission.s3_bucket, submission.s3_key)
                                }
                              >
                                <Download className="h-4 w-4 mr-1" />
                                <span className="text-xs truncate max-w-[120px]">
                                  {submission.file_name}
                                </span>
                              </Button>
                              <span className="text-xs text-muted-foreground">
                                {formatFileSize(submission.file_size)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </td>
                        <td className="p-3">
                          <p className="text-xs">{formatDate(submission.submitted_at)}</p>
                        </td>
                        <td className="p-3">
                          <Badge className={statusColors[submission.status]}>
                            {getHomeworkStatusInfo(submission.status).label}
                          </Badge>
                          {submission.admin_comment && (
                            <MessageSquare className="inline-block h-3 w-3 ml-1 text-muted-foreground" />
                          )}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onOpenSubmission(submission.id)}
                            >
                              {getSubmissionActionLabel(submission.status)}
                            </Button>
                            {submission.student?.id && lesson?.id && submission.homework_item_id && (
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                title="Открыть курс студента"
                                onClick={() => openStudentCourse(submission)}
                              >
                                <ExternalLink className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {!isLoading && (
            <div className="text-xs text-muted-foreground text-center mt-4">
              Показано {filteredSubmissions.length} из {submissions.length} записей
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selectedSubmissionId} onOpenChange={(open) => !open && onCloseSubmission()}>
        <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
          <DialogHeader>
            <DialogTitle>Карточка домашнего задания</DialogTitle>
          </DialogHeader>

          {selectedSubmission && !isSelectedSubmissionLoading ? (
            <div className="space-y-0">
              <div className={EDIT_DIALOG_STYLES.scrollableArea}>
                <Card className={EDIT_DIALOG_STYLES.card}>
                  <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                    <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                      <User className={EDIT_DIALOG_STYLES.icon} />
                      <span>Студент и статус</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className={EDIT_DIALOG_STYLES.cardContent}>
                    <div className="flex items-start gap-4">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">
                          {selectedSubmission.student?.last_name}{' '}
                          {selectedSubmission.student?.first_name}{' '}
                          {selectedSubmission.student?.middle_name}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                          {selectedSubmission.student?.email}
                        </p>
                        <p className="text-sm text-muted-foreground mt-3">
                          {getStatusSummary(selectedSubmission.status)}
                        </p>
                      </div>
                      <Badge className={statusColors[selectedSubmission.status]}>
                        {getHomeworkStatusInfo(selectedSubmission.status).label}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card className={EDIT_DIALOG_STYLES.card}>
                  <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                    <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                      <FileText className={EDIT_DIALOG_STYLES.icon} />
                      <span>Контекст задания</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className={EDIT_DIALOG_STYLES.cardContent}>
                    <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
                      <div className={EDIT_DIALOG_STYLES.verticalStack}>
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Модуль</Label>
                          <div className={`${EDIT_DIALOG_STYLES.input} rounded-md border px-3 py-2 text-sm`}>
                            {selectedSubmission.homework_item?.lesson?.module?.name || '—'}
                          </div>
                        </div>
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Урок</Label>
                          <div className={`${EDIT_DIALOG_STYLES.input} rounded-md border px-3 py-2 text-sm`}>
                            {selectedSubmission.homework_item?.lesson?.name || '—'}
                          </div>
                        </div>
                      </div>
                      <div className={EDIT_DIALOG_STYLES.verticalStack}>
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Пункт ДЗ</Label>
                          <div className={`${EDIT_DIALOG_STYLES.input} rounded-md border px-3 py-2 text-sm`}>
                            {selectedSubmission.homework_item?.name || '—'}
                          </div>
                        </div>
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Дата отправки</Label>
                          <div className={`${EDIT_DIALOG_STYLES.input} rounded-md border px-3 py-2 text-sm`}>
                            {formatDate(selectedSubmission.submitted_at)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className={EDIT_DIALOG_STYLES.card}>
                  <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                    <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                      <Download className={EDIT_DIALOG_STYLES.icon} />
                      <span>Файл и действия</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className={EDIT_DIALOG_STYLES.cardContent}>
                    {selectedSubmission.file_name ? (
                      <div className="space-y-4">
                        <div className="rounded-lg border bg-card/50 px-4 py-3">
                          <div className="flex items-center justify-between gap-4">
                            <div className="min-w-0">
                              <p className="font-medium text-sm truncate">{selectedSubmission.file_name}</p>
                              <p className="text-xs text-muted-foreground mt-1">
                                {formatFileSize(selectedSubmission.file_size)} | Загружено:{' '}
                                {formatDate(selectedSubmission.submitted_at)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="bg-background"
                                onClick={() =>
                                  selectedSubmission.s3_bucket &&
                                  selectedSubmission.s3_key &&
                                  onView(selectedSubmission.s3_bucket, selectedSubmission.s3_key)
                                }
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                Посмотреть
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                className="bg-background"
                                onClick={() =>
                                  selectedSubmission.s3_bucket &&
                                  selectedSubmission.s3_key &&
                                  onDownload(selectedSubmission.s3_bucket, selectedSubmission.s3_key)
                                }
                              >
                                <Download className="h-4 w-4 mr-1" />
                                Скачать
                              </Button>
                              {selectedSubmission.student?.id &&
                                selectedSubmission.homework_item?.lesson?.id &&
                                selectedSubmission.homework_item_id && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="bg-background"
                                    onClick={() => openStudentCourse(selectedSubmission)}
                                  >
                                    <ExternalLink className="h-4 w-4 mr-1" />
                                    Курс студента
                                  </Button>
                                )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : onAdminUpload ? (
                      <div className="rounded-lg border border-dashed bg-card/40 px-4 py-6">
                        <input
                          type="file"
                          ref={adminFileInputRef}
                          className="hidden"
                          onChange={async (event) => {
                            const file = event.target.files?.[0];

                            if (
                              file &&
                              selectedSubmission.student?.id &&
                              selectedSubmission.homework_item_id
                            ) {
                              setAdminUploading(true);
                              try {
                                await onAdminUpload(
                                  selectedSubmission.student.id,
                                  selectedSubmission.homework_item_id,
                                  file
                                );
                                onRefresh();
                                onCloseSubmission();
                              } finally {
                                setAdminUploading(false);
                                event.target.value = '';
                              }
                            }
                          }}
                        />
                        <div className="text-center">
                          <p className="text-sm text-muted-foreground mb-3">
                            Студент еще не загрузил файл
                          </p>
                          <Button
                            variant="outline"
                            size="sm"
                            className="bg-background"
                            disabled={adminUploading}
                            onClick={() => adminFileInputRef.current?.click()}
                          >
                            {adminUploading ? (
                              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                            ) : (
                              <Upload className="h-4 w-4 mr-1" />
                            )}
                            Загрузить за студента
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>

                <Card className={EDIT_DIALOG_STYLES.card}>
                  <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                    <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                      <Clock className={EDIT_DIALOG_STYLES.icon} />
                      <span>История действий</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className={EDIT_DIALOG_STYLES.cardContent}>
                    {submissionTimeline.length > 0 ? (
                      <div className="max-h-64 space-y-3 overflow-y-auto pr-2">
                        {submissionTimeline.map((timelineEvent) => {
                          const eventInfo = getHomeworkTimelineEventInfo(timelineEvent.event_type);
                          const actorName = formatActor(
                            timelineEvent.actor?.first_name,
                            timelineEvent.actor?.last_name
                          );

                          return (
                            <div key={timelineEvent.id} className="rounded-lg border bg-card/50 px-4 py-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                  variant="outline"
                                  className={`${eventInfo.bgColor} ${eventInfo.color} ${eventInfo.borderColor}`}
                                >
                                  {eventInfo.label}
                                </Badge>
                                <span className="text-xs text-muted-foreground">
                                  {formatDate(timelineEvent.created_at)}
                                </span>
                                {actorName && (
                                  <span className="text-xs text-muted-foreground">
                                    • {actorName}
                                  </span>
                                )}
                              </div>
                              {timelineEvent.admin_comment && (
                                <div className="mt-2">
                                  <span className="text-xs font-medium text-muted-foreground/70">
                                    Комментарий:
                                  </span>
                                  <p className="mt-0.5 text-sm text-muted-foreground whitespace-pre-wrap">
                                    {timelineEvent.admin_comment}
                                  </p>
                                </div>
                              )}
                              {timelineEvent.file_name && (
                                <p className="mt-2 text-xs text-muted-foreground">
                                  <span className="font-medium text-muted-foreground/70">Файл: </span>
                                  {timelineEvent.file_name}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        История действий пока пуста.
                      </p>
                    )}

                    {isDecisionMode && (
                      <div className="mt-6 border-t pt-6">
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>
                            Комментарий к этому решению
                          </Label>
                          <textarea
                            value={reviewComment}
                            onChange={(event) => setReviewComment(event.target.value)}
                            placeholder="Оставьте комментарий для студента (необязательно)..."
                            className={EDIT_DIALOG_STYLES.textarea}
                          />
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              <div className={EDIT_DIALOG_STYLES.actionButtons}>
                {isDecisionMode ? (
                  <>
                    <Button
                      className={EDIT_DIALOG_STYLES.primaryButton}
                      onClick={() => handleReview('approved')}
                      disabled={isReviewing ?? false}
                    >
                      {(isReviewing ?? false) ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <CheckCircle className="h-4 w-4 mr-2" />
                      )}
                      {(isReviewing ?? false) ? 'Сохранение...' : 'Утвердить'}
                    </Button>
                    <Button
                      variant="destructive"
                      className="flex-1"
                      onClick={() => handleReview('needs_revision')}
                      disabled={isReviewing ?? false}
                    >
                      {(isReviewing ?? false) ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <XCircle className="h-4 w-4 mr-2" />
                      )}
                      {(isReviewing ?? false) ? 'Сохранение...' : 'На доработку'}
                    </Button>
                    <Button
                      variant="outline"
                      className="bg-background"
                      onClick={() => {
                        if (reviewMode === 'reviseDecision') {
                          setReviewMode('view');
                          setReviewComment('');
                          return;
                        }

                        onCloseSubmission();
                      }}
                    >
                      {reviewMode === 'reviseDecision' ? 'Назад' : 'Отмена'}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      className={EDIT_DIALOG_STYLES.primaryButton}
                      onClick={() => setReviewMode('reviseDecision')}
                    >
                      Изменить решение
                    </Button>
                    <Button variant="outline" className="bg-background" onClick={onCloseSubmission}>
                      Закрыть
                    </Button>
                  </>
                )}
              </div>
            </div>
          ) : isSelectedSubmissionLoading ? (
            <div className="py-12 text-center text-muted-foreground">
              <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin" />
              <p>Загрузка карточки...</p>
            </div>
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              <p>Работа не найдена или больше не доступна в текущей очереди.</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
