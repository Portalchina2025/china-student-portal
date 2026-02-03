import { useState } from 'react';
import {
  CheckCircle,
  Clock,
  Download,
  FileText,
  MessageSquare,
  RefreshCw,
  Search,
  User,
  XCircle,
} from 'lucide-react';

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

import { getHomeworkStatusInfo, type HomeworkStatus } from '@entities/admission';
import type { SubmissionWithDetails } from '@entities/admission/api/adminApi';

interface AdminSubmissionsReviewProps {
  submissions: SubmissionWithDetails[];
  statusFilter: string;
  onStatusFilterChange: (status: string) => void;
  onReview: (id: string, status: 'approved' | 'needs_revision', comment?: string) => void;
  onDownload: (bucket: string, key: string) => void;
  onRefresh: () => void;
  isLoading?: boolean;
  stats?: {
    total: number;
    pending_review: number;
    needs_revision: number;
    approved: number;
  };
}

const statusColors: Record<HomeworkStatus, string> = {
  not_uploaded: 'bg-gray-100 text-gray-800',
  pending_review: 'bg-orange-100 text-orange-800',
  needs_revision: 'bg-red-100 text-red-800',
  approved: 'bg-green-100 text-green-800',
};

export function AdminSubmissionsReview({
  submissions,
  statusFilter,
  onStatusFilterChange,
  onReview,
  onDownload,
  onRefresh,
  isLoading,
  stats,
}: AdminSubmissionsReviewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [reviewingSubmission, setReviewingSubmission] = useState<SubmissionWithDetails | null>(null);
  const [reviewComment, setReviewComment] = useState('');

  const filteredSubmissions = submissions.filter((s) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const studentName = `${s.student?.first_name || ''} ${s.student?.last_name || ''}`.toLowerCase();
    const lessonName = s.homework_item?.lesson?.name?.toLowerCase() || '';
    const moduleName = s.homework_item?.lesson?.module?.name?.toLowerCase() || '';
    const itemName = s.homework_item?.name?.toLowerCase() || '';
    return (
      studentName.includes(query) ||
      lessonName.includes(query) ||
      moduleName.includes(query) ||
      itemName.includes(query)
    );
  });

  const handleOpenReview = (submission: SubmissionWithDetails) => {
    setReviewingSubmission(submission);
    setReviewComment(submission.admin_comment || '');
  };

  const handleReview = (status: 'approved' | 'needs_revision') => {
    if (!reviewingSubmission) return;
    onReview(reviewingSubmission.id, status, reviewComment);
    setReviewingSubmission(null);
    setReviewComment('');
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6">
      {/* Статистика */}
      {stats && (
        <div className="grid grid-cols-4 gap-4">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Всего</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <FileText className="h-8 w-8 text-gray-400" />
            </div>
          </Card>
          <Card className="p-4 border-l-4 border-l-orange-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">На проверке</p>
                <p className="text-2xl font-bold text-orange-600">{stats.pending_review}</p>
              </div>
              <Clock className="h-8 w-8 text-orange-400" />
            </div>
          </Card>
          <Card className="p-4 border-l-4 border-l-red-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">На доработке</p>
                <p className="text-2xl font-bold text-red-600">{stats.needs_revision}</p>
              </div>
              <XCircle className="h-8 w-8 text-red-400" />
            </div>
          </Card>
          <Card className="p-4 border-l-4 border-l-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Утверждено</p>
                <p className="text-2xl font-bold text-green-600">{stats.approved}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-400" />
            </div>
          </Card>
        </div>
      )}

      {/* Фильтры */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">Загруженные домашние задания</CardTitle>
            <Button variant="outline" size="sm" onClick={onRefresh} disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 mr-1 ${isLoading ? 'animate-spin' : ''}`} />
              Обновить
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Поиск по студенту, уроку или модулю..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Статус" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все статусы</SelectItem>
                <SelectItem value="pending_review">На проверке</SelectItem>
                <SelectItem value="needs_revision">На доработке</SelectItem>
                <SelectItem value="approved">Утверждено</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Таблица */}
          {filteredSubmissions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>Нет загруженных домашних заданий</p>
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
                  {filteredSubmissions.map((submission) => (
                    <tr key={submission.id} className="border-t hover:bg-muted/30">
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <User className="h-4 w-4 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium text-sm">
                              {submission.student?.last_name} {submission.student?.first_name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {submission.student?.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <p className="text-sm font-medium">
                          {submission.homework_item?.lesson?.module?.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {submission.homework_item?.lesson?.name}
                        </p>
                      </td>
                      <td className="p-3">
                        <p className="text-sm">{submission.homework_item?.name}</p>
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
                              <span className="text-xs truncate max-w-[100px]">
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
                      <td className="p-3 text-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleOpenReview(submission)}
                        >
                          Проверить
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="text-xs text-muted-foreground text-center mt-4">
            Показано {filteredSubmissions.length} из {submissions.length} записей
          </div>
        </CardContent>
      </Card>

      {/* Диалог проверки */}
      <Dialog open={!!reviewingSubmission} onOpenChange={() => setReviewingSubmission(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Проверка домашнего задания</DialogTitle>
          </DialogHeader>

          {reviewingSubmission && (
            <div className="space-y-4">
              {/* Информация о студенте */}
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">
                    {reviewingSubmission.student?.last_name}{' '}
                    {reviewingSubmission.student?.first_name}{' '}
                    {reviewingSubmission.student?.middle_name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {reviewingSubmission.student?.email}
                  </p>
                </div>
              </div>

              {/* Информация о задании */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Модуль:</span>
                  <span className="font-medium">
                    {reviewingSubmission.homework_item?.lesson?.module?.name}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Урок:</span>
                  <span className="font-medium">
                    {reviewingSubmission.homework_item?.lesson?.name}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Пункт ДЗ:</span>
                  <span className="font-medium">{reviewingSubmission.homework_item?.name}</span>
                </div>
              </div>

              {/* Файл */}
              {reviewingSubmission.file_name && (
                <div className="p-3 rounded-lg border">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-primary" />
                      <div>
                        <p className="font-medium text-sm">{reviewingSubmission.file_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(reviewingSubmission.file_size)} | Загружено:{' '}
                          {formatDate(reviewingSubmission.submitted_at)}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        reviewingSubmission.s3_bucket &&
                        reviewingSubmission.s3_key &&
                        onDownload(reviewingSubmission.s3_bucket, reviewingSubmission.s3_key)
                      }
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Скачать
                    </Button>
                  </div>
                </div>
              )}

              {/* Комментарий */}
              <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                <Label className={EDIT_DIALOG_STYLES.label}>Комментарий администратора</Label>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Оставьте комментарий для студента (необязательно)..."
                  className={EDIT_DIALOG_STYLES.textarea}
                />
              </div>

              {/* Кнопки действий */}
              <div className="flex gap-2 pt-2">
                <Button
                  className="flex-1 bg-green-600 hover:bg-green-700"
                  onClick={() => handleReview('approved')}
                  disabled={isLoading}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Утвердить
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={() => handleReview('needs_revision')}
                  disabled={isLoading}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  На доработку
                </Button>
              </div>

              <Button
                variant="outline"
                className="w-full"
                onClick={() => setReviewingSubmission(null)}
              >
                Отмена
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
