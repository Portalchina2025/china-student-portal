import { FC } from 'react';
import { Clock, ExternalLink, Play, Video } from 'lucide-react';

import { cn } from '@shared/lib/utils';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/ui/card';
import { Input } from '@shared/ui/input';
import { Label } from '@shared/ui/label';
import { Skeleton } from '@shared/ui/skeleton';
import type {
  AdmissionLesson,
  AdmissionModule,
  HomeworkStatus,
  StudentHomeworkSubmission,
} from '@entities/admission';
import {
  getHomeworkStatusInfo,
  getLessonHomeworkStatus,
  useLessonSubmissions,
} from '@entities/admission';

import { HomeworkSection } from './HomeworkSection';
import { MaterialsList } from './MaterialsList';

interface LessonDetailsProps {
  lesson: AdmissionLesson | null;
  isLoading: boolean;
  studentId?: string;
  isAdminView?: boolean;
}

const LessonDetails: FC<LessonDetailsProps> = ({
  lesson,
  isLoading,
  studentId,
  isAdminView = false,
}) => {
  const homeworkItems = lesson?.homework_items || [];
  const { data: submissions = [] } = useLessonSubmissions(studentId, homeworkItems);

  if (isLoading) {
    return (
      <Card className="h-full">
        <CardHeader>
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2 mt-2" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-48 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!lesson) {
    return (
      <Card className="h-full flex items-center justify-center">
        <CardContent className="text-center py-12">
          <Video className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">
            Выберите урок из списка слева
          </p>
        </CardContent>
      </Card>
    );
  }

  const module = lesson.module as AdmissionModule | undefined;
  const materials = lesson.materials || [];

  // Определяем общий статус ДЗ для урока
  const overallStatus = getLessonHomeworkStatus(homeworkItems, submissions);
  const statusInfo = getHomeworkStatusInfo(overallStatus);

  const formatDuration = (minutes: number): string => {
    if (minutes < 60) return `${minutes} мин`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours} ч ${mins} мин` : `${hours} ч`;
  };

  const openVideoLink = () => {
    if (lesson.video_url) {
      window.open(lesson.video_url, '_blank');
    }
  };

  return (
    <div className="space-y-4">
      {/* Заголовок урока */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              {module && (
                <p className="text-sm text-muted-foreground mb-1">
                  Модуль: {module.name}
                </p>
              )}
              <CardTitle className="text-xl">{lesson.name}</CardTitle>
              {lesson.description && (
                <p className="text-sm text-muted-foreground mt-2">
                  {lesson.description}
                </p>
              )}
            </div>
            {homeworkItems.length > 0 && (
              <Badge
                variant="outline"
                className={cn(
                  'text-sm px-3 py-1',
                  statusInfo.bgColor,
                  statusInfo.color,
                  statusInfo.borderColor
                )}
              >
                {statusInfo.label}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4 text-sm">
            {lesson.duration_minutes > 0 && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Play className="h-4 w-4" />
                <span>Длительность: {formatDuration(lesson.duration_minutes)}</span>
              </div>
            )}
            {lesson.homework_duration_minutes > 0 && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>Время на ДЗ: {formatDuration(lesson.homework_duration_minutes)}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Видео урока */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Video className="h-5 w-5 text-accent" />
            Видео урока
          </CardTitle>
        </CardHeader>
        <CardContent>
          {lesson.video_url ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Input
                  value={lesson.video_url}
                  readOnly
                  className="flex-1 bg-muted"
                />
                <Button
                  variant="outline"
                  onClick={openVideoLink}
                  className="flex-shrink-0"
                >
                  <ExternalLink className="h-4 w-4 mr-1" />
                  Открыть
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Нажмите кнопку "Открыть" для перехода к видео
              </p>
            </div>
          ) : (
            <div className="text-center py-6 text-muted-foreground">
              <Video className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">Видео для этого урока еще не добавлено</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Материалы урока */}
      <MaterialsList materials={materials} />

      {/* Домашнее задание */}
      <HomeworkSection
        homeworkItems={homeworkItems}
        submissions={submissions}
        studentId={studentId}
        isAdminView={isAdminView}
      />
    </div>
  );
};

export { LessonDetails };
