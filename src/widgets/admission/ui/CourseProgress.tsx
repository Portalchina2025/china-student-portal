import { FC } from 'react';
import { Award, BookOpen, CheckCircle } from 'lucide-react';

import { cn } from '@shared/lib/utils';
import { Card, CardContent } from '@shared/ui/card';
import { Progress } from '@shared/ui/progress';
import type { CourseProgress as CourseProgressType } from '@entities/admission';

interface CourseProgressProps {
  progress: CourseProgressType;
}

const CourseProgress: FC<CourseProgressProps> = ({ progress }) => {
  const {
    totalLessons,
    completedLessons,
    totalHomeworkItems,
    approvedHomeworkItems,
    progressPercent,
  } = progress;

  return (
    <Card className="bg-gradient-to-r from-accent/5 to-accent/10 border-accent/20">
      <CardContent className="py-4">
        <div className="flex items-center gap-6">
          {/* Прогресс-бар */}
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-accent" />
                <span className="font-medium">Общий прогресс курса</span>
              </div>
              <span className="text-lg font-bold text-accent">{progressPercent}%</span>
            </div>
            <Progress
              value={progressPercent}
              className="h-3 bg-accent/20"
            />
          </div>

          {/* Статистика */}
          <div className="flex items-center gap-6 border-l pl-6">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-accent/10 rounded-full flex items-center justify-center">
                <BookOpen className="h-5 w-5 text-accent" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Уроков пройдено</p>
                <p className="font-semibold">
                  {completedLessons} / {totalLessons}
                </p>
              </div>
            </div>

            {totalHomeworkItems > 0 && (
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">ДЗ принято</p>
                  <p className="font-semibold">
                    {approvedHomeworkItems} / {totalHomeworkItems}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export { CourseProgress };
