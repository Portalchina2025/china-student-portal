import { FC, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle,
  ChevronDown,
  Clock,
  Download,
  FileText,
  Loader2,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';

import { cn } from '@shared/lib/utils';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@shared/ui/collapsible';
import { useToast } from '@shared/hooks/use-toast';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import type {
  AdmissionHomeworkItem,
  HomeworkStatus,
  HomeworkTimelineEvent,
  StudentHomeworkSubmission,
} from '@entities/admission';
import {
  getHomeworkStatusInfo,
  getHomeworkTimelineEventInfo,
  useDeleteHomework,
  useDownloadHomework,
  useHomeworkTimeline,
  useUploadHomework,
} from '@entities/admission';

interface HomeworkSectionProps {
  homeworkItems: AdmissionHomeworkItem[];
  submissions: StudentHomeworkSubmission[];
  studentId?: string;
  lessonDescription?: string;
  highlightHomeworkItemId?: string | null;
  shouldFocusHomework?: boolean;
  isLocked?: boolean;
}

const statusIcons: Record<HomeworkStatus, JSX.Element> = {
  not_uploaded: <AlertCircle className="h-4 w-4 text-gray-400" />,
  pending_review: <Clock className="h-4 w-4 text-orange-500" />,
  needs_revision: <XCircle className="h-4 w-4 text-red-500" />,
  approved: <CheckCircle className="h-4 w-4 text-green-500" />,
};

const MAX_HOMEWORK_FILE_SIZE = 50 * 1024 * 1024;

const HomeworkSection: FC<HomeworkSectionProps> = ({
  homeworkItems,
  submissions,
  studentId,
  highlightHomeworkItemId,
  shouldFocusHomework = false,
  isLocked = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const uploadHomework = useUploadHomework();
  const deleteHomework = useDeleteHomework();
  const downloadHomework = useDownloadHomework();
  const { toast } = useToast();
  const [currentUploadItemId, setCurrentUploadItemId] = useState<string | null>(null);
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(null);
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState<Record<string, boolean>>({});

  const submissionIds = useMemo(() => submissions.map((s) => s.id), [submissions]);
  const homeworkItemIds = useMemo(() => new Set(homeworkItems.map((i) => i.id)), [homeworkItems]);
  const { data: timeline = [] } = useHomeworkTimeline(submissionIds);

  const timelineBySubmission = timeline.reduce<Record<string, HomeworkTimelineEvent[]>>(
    (acc, event) => {
      if (!acc[event.submission_id]) acc[event.submission_id] = [];
      acc[event.submission_id].push(event);
      return acc;
    },
    {}
  );

  const getSubmission = (itemId: string) =>
    submissions.find((s) => s.homework_item_id === itemId);

  const handleFileSelect = (itemId: string) => {
    setCurrentUploadItemId(itemId);
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && currentUploadItemId) {
      if (file.size > MAX_HOMEWORK_FILE_SIZE) {
        toast({
          title: 'Файл слишком большой',
          description: 'Максимальный размер — 50 МБ.',
          variant: 'destructive',
        });
        event.target.value = '';
        setCurrentUploadItemId(null);
        return;
      }
      uploadHomework.mutate(
        { homeworkItemId: currentUploadItemId, file, studentId },
        { onSettled: () => setCurrentUploadItemId(null) }
      );
    }
    event.target.value = '';
  };

  const canEdit = (submission: StudentHomeworkSubmission | undefined): boolean => {
    if (!submission) return true;
    return submission.status === 'not_uploaded' || submission.status === 'needs_revision';
  };

  const formatDate = (date: string | null | undefined): string => {
    if (!date) return '';
    return new Date(date).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatActor = (event: HomeworkTimelineEvent): string | null => {
    const fullName = [event.actor?.last_name, event.actor?.first_name]
      .filter(Boolean)
      .join(' ')
      .trim();
    if (fullName) return fullName;
    if (event.actor_role === 'admin') return 'Куратор';
    if (event.actor_role === 'student') return 'Вы';
    return null;
  };

  const preferredOpenItemId = useMemo(() => {
    if (highlightHomeworkItemId && homeworkItemIds.has(highlightHomeworkItemId)) {
      return highlightHomeworkItemId;
    }
    const actionable = homeworkItems.find((item) => {
      const s = (getSubmission(item.id)?.status as HomeworkStatus) || 'not_uploaded';
      return s === 'needs_revision' || s === 'not_uploaded';
    });
    if (actionable) return actionable.id;
    if (homeworkItems.length === 1) return homeworkItems[0].id;
    return null;
  }, [getSubmission, highlightHomeworkItemId, homeworkItemIds, homeworkItems]);

  useEffect(() => {
    if (!highlightHomeworkItemId || !shouldFocusHomework) return;
    const target = itemRefs.current[highlightHomeworkItemId];
    if (!target) return;
    setExpandedItemId(highlightHomeworkItemId);
    setActiveHighlightId(highlightHomeworkItemId);
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const tid = window.setTimeout(
      () => setActiveHighlightId((c) => (c === highlightHomeworkItemId ? null : c)),
      2600
    );
    return () => window.clearTimeout(tid);
  }, [highlightHomeworkItemId, shouldFocusHomework, homeworkItems.length]);

  useEffect(() => {
    setExpandedItemId((current) => {
      if (highlightHomeworkItemId && preferredOpenItemId) return preferredOpenItemId;
      if (current && homeworkItemIds.has(current)) return current;
      return preferredOpenItemId;
    });
  }, [highlightHomeworkItemId, homeworkItemIds, preferredOpenItemId]);

  if (homeworkItems.length === 0) return null;

  const toggleItem = (itemId: string) =>
    setExpandedItemId((current) => (current === itemId ? null : itemId));

  return (
    <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b flex items-center gap-2">
        <Upload className="h-5 w-5 text-accent" />
        <h3 className="text-base font-semibold">Домашнее задание</h3>
        {isLocked && (
          <span className="ml-auto text-xs text-muted-foreground">
            Сначала завершите предыдущий урок
          </span>
        )}
      </div>

      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        onChange={handleFileChange}
        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.zip,.rar"
      />

      <div className="p-4 space-y-2">
        {homeworkItems.map((item) => {
          const submission = getSubmission(item.id);
          const status: HomeworkStatus =
            (submission?.status as HomeworkStatus) || 'not_uploaded';
          const statusInfo = getHomeworkStatusInfo(status);
          const submissionTimeline = submission
            ? timelineBySubmission[submission.id] || []
            : [];
          const latestReview = [...submissionTimeline]
            .reverse()
            .find((e) => e.event_type === 'approved' || e.event_type === 'needs_revision');
          const isUploading = uploadHomework.isPending && currentUploadItemId === item.id;
          const isDeleting =
            deleteHomework.isPending &&
            deleteHomework.variables?.submission?.homework_item_id === item.id;
          const isDownloading =
            downloadHomework.isPending &&
            downloadHomework.variables?.key === submission?.s3_key;
          const feedbackComment = latestReview?.admin_comment || submission?.admin_comment;
          const feedbackDate = latestReview?.created_at || submission?.reviewed_at;
          const isExpanded = expandedItemId === item.id;
          const actionLabel =
            submission?.s3_key && status === 'needs_revision'
              ? 'Загрузить исправление'
              : submission?.s3_key
                ? 'Заменить'
                : 'Загрузить';

          return (
            <div
              key={item.id}
              ref={(el) => {
                itemRefs.current[item.id] = el;
              }}
              className={cn(
                'rounded-xl border overflow-hidden transition-all',
                activeHighlightId === item.id &&
                  'ring-2 ring-primary/60 ring-offset-2 ring-offset-background'
              )}
            >
              {/* Summary row — same density as MaterialsList item */}
              <button
                type="button"
                onClick={() => toggleItem(item.id)}
                className={cn(
                  'flex w-full items-center justify-between gap-3 p-3 text-left transition-colors',
                  isExpanded ? 'bg-accent/[0.04]' : 'hover:bg-accent/[0.04]'
                )}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-accent/10">
                    {statusIcons[status]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{item.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 text-xs',
                          statusInfo.color
                        )}
                      >
                        {statusInfo.label}
                      </span>
                      {submission?.file_name && (
                        <>
                          <span className="text-xs text-muted-foreground">·</span>
                          <span className="text-xs text-muted-foreground truncate">
                            {submission.file_name}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <ChevronDown
                  className={cn(
                    'h-4 w-4 text-muted-foreground transition-transform flex-shrink-0',
                    isExpanded && 'rotate-180'
                  )}
                />
              </button>

              {/* Expanded details */}
              {isExpanded && (
                <div className="border-t px-4 py-3 space-y-3">
                  {item.description && (
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  )}

                  {/* File row + actions — single line */}
                  <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-accent/[0.04]">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center flex-shrink-0">
                        <FileText className="h-4 w-4 text-accent" />
                      </div>
                      <div className="min-w-0 flex-1">
                        {submission?.file_name ? (
                          <>
                            <p className="text-sm font-medium truncate">
                              {submission.file_name}
                            </p>
                            {submission.submitted_at && (
                              <p className="text-[11px] text-muted-foreground">
                                Загружено {formatDate(submission.submitted_at)}
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="text-sm text-muted-foreground">Файл не загружен</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 ml-3 flex-shrink-0">
                      {submission?.s3_key && submission.s3_bucket && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8"
                          onClick={() =>
                            downloadHomework.mutate({
                              bucket: submission.s3_bucket!,
                              key: submission.s3_key!,
                            })
                          }
                          disabled={isDownloading}
                        >
                          {isDownloading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <Download className="h-4 w-4 mr-1" />
                              Скачать
                            </>
                          )}
                        </Button>
                      )}
                      {canEdit(submission) && (
                        <>
                          <Button
                            variant={submission?.s3_key ? 'outline' : 'default'}
                            size="sm"
                            className="h-8"
                            onClick={() => handleFileSelect(item.id)}
                            disabled={isUploading || isLocked}
                            title={isLocked ? 'Сначала завершите предыдущий урок' : undefined}
                          >
                            {isUploading ? (
                              <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                            ) : (
                              <Upload className="h-4 w-4 mr-1" />
                            )}
                            {isUploading ? 'Загрузка...' : actionLabel}
                          </Button>
                          {submission?.s3_key && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => deleteHomework.mutate({ submission, studentId })}
                              disabled={isDeleting || isLocked}
                            >
                              {isDeleting ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Status feedback */}
                  {status === 'needs_revision' && feedbackComment && (
                    <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                      <p className="text-sm font-medium text-red-700">Что нужно исправить</p>
                      {feedbackDate && (
                        <p className="text-xs text-red-500 mt-0.5">
                          {formatDate(feedbackDate)}
                        </p>
                      )}
                      <p className="mt-2 text-sm text-red-800 whitespace-pre-wrap">
                        {feedbackComment}
                      </p>
                    </div>
                  )}

                  {status === 'pending_review' && (
                    <div className="rounded-xl border border-orange-200 bg-orange-50 px-4 py-3">
                      <p className="text-sm font-medium text-orange-700">На проверке</p>
                      <p className="text-xs text-orange-600 mt-0.5">
                        Отправлено куратору {formatDate(submission?.submitted_at)}
                      </p>
                    </div>
                  )}

                  {status === 'approved' && (
                    <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3">
                      <p className="text-sm font-medium text-green-700">Принято</p>
                      <p className="text-xs text-green-600 mt-0.5">
                        {formatDate(submission?.reviewed_at)}
                      </p>
                    </div>
                  )}

                  {/* Timeline — collapsible */}
                  {submissionTimeline.length > 0 && (
                    <Collapsible
                      open={!!historyOpen[item.id]}
                      onOpenChange={(open) =>
                        setHistoryOpen((c) => ({ ...c, [item.id]: open }))
                      }
                    >
                      <CollapsibleTrigger className="flex w-full items-center justify-between py-2 text-left">
                        <span className="text-sm font-medium">История проверки</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            {submissionTimeline.length}
                          </span>
                          <ChevronDown
                            className={cn(
                              'h-4 w-4 text-muted-foreground transition-transform',
                              historyOpen[item.id] && 'rotate-180'
                            )}
                          />
                        </div>
                      </CollapsibleTrigger>

                      <CollapsibleContent>
                        <div className="space-y-1.5 pt-2">
                          {submissionTimeline.map((evt) => {
                            const info = getHomeworkTimelineEventInfo(evt.event_type);
                            const actor = formatActor(evt);
                            return (
                              <div
                                key={evt.id}
                                className="rounded-lg border px-3 py-2"
                              >
                                <div className="flex flex-wrap items-center gap-2">
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      'text-[11px]',
                                      info.color,
                                      info.bgColor,
                                      info.borderColor
                                    )}
                                  >
                                    {info.label}
                                  </Badge>
                                  <span className="text-[11px] text-muted-foreground">
                                    {formatDate(evt.created_at)}
                                  </span>
                                  {actor && (
                                    <span className="text-[11px] text-muted-foreground">
                                      · {actor}
                                    </span>
                                  )}
                                </div>
                                {evt.admin_comment && (
                                  <div className="mt-1.5">
                                    <span className="text-[11px] font-medium text-muted-foreground/70">
                                      Комментарий:
                                    </span>
                                    <p className="mt-0.5 text-xs text-muted-foreground whitespace-pre-wrap">
                                      {evt.admin_comment}
                                    </p>
                                  </div>
                                )}
                                {evt.file_name && (
                                  <p className="mt-1 text-[11px] text-muted-foreground">
                                    <span className="font-medium text-muted-foreground/70">Файл: </span>
                                    {evt.file_name}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export { HomeworkSection };
