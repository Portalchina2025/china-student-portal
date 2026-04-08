import { FC } from 'react';
import { ArrowRight, CheckCircle, Clock, ExternalLink, Play, Trophy, Video } from 'lucide-react';

import { cn } from '@shared/lib/utils';

import { Button } from '@shared/ui/button';
import { Skeleton } from '@shared/ui/skeleton';
import type {
  AdmissionLesson,
  AdmissionModule,
  HomeworkStatus,
} from '@entities/admission';
import {
  getHomeworkStatusInfo,
  getLessonHomeworkStatus,
  useMarkLessonCompleted,
  useLessonSubmissions,
} from '@entities/admission';

import { HomeworkSection } from './HomeworkSection';
import { MaterialsList } from './MaterialsList';

export type LessonNavAction =
  | { type: 'next_lesson'; lessonName: string }
  | { type: 'next_module'; moduleName: string }
  | { type: 'finish_course' };

interface LessonDetailsProps {
  lesson: AdmissionLesson | null;
  isLoading: boolean;
  studentId?: string;
  completedLessonIds?: string[];
  highlightHomeworkItemId?: string | null;
  shouldFocusHomework?: boolean;
  navAction?: LessonNavAction | null;
  onNavAction?: () => void;
  isLocked?: boolean;
}

const getVideoEmbedUrl = (url: string): string | null => {
  const trimmed = url.trim();
  if (!trimmed) return null;
  // RuTube
  const rutubeMatch = trimmed.match(/rutube\.ru\/video\/([a-f0-9]+)/i);
  if (rutubeMatch) return `https://rutube.ru/play/embed/${rutubeMatch[1]}`;
  const rutubeEmbed = trimmed.match(/rutube\.ru\/play\/embed\/([a-f0-9]+)/i);
  if (rutubeEmbed) return trimmed;
  // YouTube (watch?v=, youtu.be/, embed/)
  const ytMatch =
    trimmed.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/i) ||
    trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}`;
  return null;
};

const formatDuration = (minutes: number): string => {
  if (minutes < 60) return `${minutes} мин`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours} ч ${mins} мин` : `${hours} ч`;
};

const LessonDetails: FC<LessonDetailsProps> = ({
  lesson,
  isLoading,
  studentId,
  completedLessonIds = [],
  highlightHomeworkItemId,
  shouldFocusHomework = false,
  navAction,
  onNavAction,
  isLocked = false,
}) => {
  const homeworkItems = lesson?.homework_items || [];
  const { data: submissions = [] } = useLessonSubmissions(studentId, homeworkItems);
  const markCompleted = useMarkLessonCompleted();

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="bg-card rounded-2xl border shadow-sm p-5">
          <Skeleton className="h-5 w-1/3 mb-2" />
          <Skeleton className="h-7 w-3/4 mb-3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
        <div className="bg-card rounded-2xl border shadow-sm p-5">
          <Skeleton className="h-48 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="bg-card rounded-2xl border shadow-sm flex items-center justify-center min-h-[400px]">
        <div className="text-center py-12">
          <Video className="h-12 w-12 mx-auto text-muted-foreground/40 mb-4" />
          <p className="text-muted-foreground">
            Выберите урок из списка слева
          </p>
        </div>
      </div>
    );
  }

  const module = lesson.module as AdmissionModule | undefined;
  const materials = lesson.materials || [];
  const overallStatus: HomeworkStatus = getLessonHomeworkStatus(homeworkItems, submissions);
  const statusInfo = getHomeworkStatusInfo(overallStatus);
  const rawUrl = lesson.video_url;
  const hasVideo = !!rawUrl && typeof rawUrl === 'string' && rawUrl.trim().length > 0;
  const embedUrl = hasVideo ? getVideoEmbedUrl(rawUrl!) : null;

  return (
    <div className="space-y-4">
      {/* Lesson header */}
      <div className="bg-card rounded-2xl border shadow-sm p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <h2 className="text-lg font-semibold leading-snug">{lesson.name}</h2>
            {module && (
              <p className="text-xs text-muted-foreground mt-1.5">
                Модуль {module.order_num + 1}. {module.name}
              </p>
            )}
            {lesson.description && (
              <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
                {lesson.description}
              </p>
            )}
          </div>
          {homeworkItems.length > 0 ? (
            <div className={cn(
              'inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border flex-shrink-0',
              statusInfo.bgColor,
              statusInfo.borderColor
            )}>
              <span className={cn('w-2 h-2 rounded-full flex-shrink-0', {
                'bg-gray-400': overallStatus === 'not_uploaded',
                'bg-orange-500': overallStatus === 'pending_review',
                'bg-red-500': overallStatus === 'needs_revision',
                'bg-green-500': overallStatus === 'approved',
              })} />
              <span className={cn('font-medium', statusInfo.color)}>{statusInfo.label}</span>
              {statusInfo.caption && (
                <span className="text-[11px] text-muted-foreground">{statusInfo.caption}</span>
              )}
            </div>
          ) : completedLessonIds.includes(lesson.id) ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs border border-green-300 bg-green-100 text-green-700 flex-shrink-0">
              <CheckCircle className="h-3.5 w-3.5" />
              <span className="font-medium">Пройден</span>
            </div>
          ) : null}
        </div>

        {(lesson.duration_minutes > 0 || lesson.homework_duration_minutes > 0) && (
          <div className="flex flex-wrap gap-4 mt-4 pt-4 border-t text-sm text-muted-foreground">
            {lesson.duration_minutes > 0 && (
              <div className="flex items-center gap-1.5">
                <Play className="h-3.5 w-3.5" />
                <span>Длительность: {formatDuration(lesson.duration_minutes)}</span>
              </div>
            )}
            {lesson.homework_duration_minutes > 0 && (
              <div className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                <span>Время на выполнение домашнего задания: {formatDuration(lesson.homework_duration_minutes)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Video */}
      {hasVideo && (
        <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
          {embedUrl ? (
              <div className="relative w-full aspect-video">
                <iframe
                  src={embedUrl}
                  className="absolute inset-0 w-full h-full"
                  allow="clipboard-write; autoplay"
                  allowFullScreen
                />
              </div>
          ) : (
            <div className="p-5 flex items-center gap-3">
              <Video className="h-5 w-5 text-accent flex-shrink-0" />
              <span className="text-sm text-muted-foreground flex-1 truncate">{lesson.video_url}</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(lesson.video_url, '_blank')}
              >
                <ExternalLink className="h-4 w-4 mr-1" />
                Открыть
              </Button>
            </div>
          )}
        </div>
      )}

      <MaterialsList materials={materials} />
      <HomeworkSection
        homeworkItems={homeworkItems}
        submissions={submissions}
        studentId={studentId}
        highlightHomeworkItemId={highlightHomeworkItemId}
        shouldFocusHomework={shouldFocusHomework}
        isLocked={isLocked}
      />

      <LessonFooterAction
        lesson={lesson}
        homeworkItems={homeworkItems}
        overallStatus={overallStatus}
        isCompleted={completedLessonIds.includes(lesson.id)}
        navAction={navAction}
        onNavAction={onNavAction}
        onMarkCompleted={() => markCompleted.mutate({ lessonId: lesson.id, studentId })}
        isMarking={markCompleted.isPending}
        isLocked={isLocked}
      />
    </div>
  );
};

interface FooterProps {
  lesson: AdmissionLesson;
  homeworkItems: AdmissionLesson['homework_items'];
  overallStatus: HomeworkStatus;
  isCompleted: boolean;
  navAction?: LessonNavAction | null;
  onNavAction?: () => void;
  onMarkCompleted: () => void;
  isMarking: boolean;
  isLocked?: boolean;
}

const LessonFooterAction: FC<FooterProps> = ({
  homeworkItems,
  overallStatus,
  isCompleted,
  navAction,
  onNavAction,
  onMarkCompleted,
  isMarking,
  isLocked = false,
}) => {
  const hasHomework = (homeworkItems?.length || 0) > 0;
  const allHomeworkApproved = hasHomework && overallStatus === 'approved';
  const isLastOfLastModule = navAction?.type === 'finish_course';

  if (!hasHomework && !isCompleted) {
    return (
      <div className="space-y-2">
        <button
          type="button"
          onClick={onMarkCompleted}
          disabled={isMarking || isLocked}
          className="w-full rounded-2xl py-3.5 text-sm font-semibold text-white bg-gradient-to-r from-indigo-500 to-accent shadow-sm hover:shadow-md hover:brightness-105 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isMarking ? 'Сохранение...' : 'Завершить урок'}
        </button>
        {isLocked && (
          <p className="text-xs text-center text-muted-foreground">
            Сначала завершите предыдущий урок
          </p>
        )}
      </div>
    );
  }

  if (hasHomework && allHomeworkApproved && isLastOfLastModule) {
    return null;
  }

  const showNav = (!hasHomework && isCompleted) || (hasHomework && allHomeworkApproved);
  if (!showNav || !navAction || !onNavAction) return null;

  const labelMap: Record<LessonNavAction['type'], string> = {
    next_lesson: `Перейти к следующему уроку: ${(navAction as { lessonName?: string }).lessonName || ''}`,
    next_module: `Перейти к следующему модулю: ${(navAction as { moduleName?: string }).moduleName || ''}`,
    finish_course: 'Завершить курс',
  };

  const iconMap: Record<LessonNavAction['type'], JSX.Element> = {
    next_lesson: <ArrowRight className="h-4 w-4 ml-2" />,
    next_module: <ArrowRight className="h-4 w-4 ml-2" />,
    finish_course: <Trophy className="h-4 w-4 ml-2" />,
  };

  return (
    <button
      type="button"
      onClick={onNavAction}
      className="w-full rounded-2xl py-3.5 text-sm font-semibold text-white bg-gradient-to-r from-indigo-500 to-accent shadow-sm hover:shadow-md hover:brightness-105 transition-all flex items-center justify-center"
    >
      {labelMap[navAction.type]}
      {iconMap[navAction.type]}
    </button>
  );
};

export { LessonDetails };
