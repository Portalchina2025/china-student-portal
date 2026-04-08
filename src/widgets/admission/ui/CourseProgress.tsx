import { FC } from 'react';
import { Award, BookOpen, CheckCircle } from 'lucide-react';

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
    <div className="bg-card rounded-2xl border shadow-sm p-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
        {/* Progress bar */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-accent" />
              <span className="text-sm font-semibold">Общий прогресс</span>
            </div>
            <span className="text-base font-bold text-accent">{progressPercent}%</span>
          </div>
          <div className="h-3 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-accent transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-5 sm:border-l sm:pl-6 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-accent/10 rounded-full flex items-center justify-center">
              <BookOpen className="h-4 w-4 text-accent" />
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground leading-tight">Пройдено</p>
              <p className="text-sm font-semibold">
                {completedLessons}<span className="text-muted-foreground font-normal"> / {totalLessons}</span>
              </p>
            </div>
          </div>

          {totalHomeworkItems > 0 && (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="h-4 w-4 text-green-600" />
              </div>
              <div>
                <p className="text-[11px] text-muted-foreground leading-tight">ДЗ принято</p>
                <p className="text-sm font-semibold">
                  {approvedHomeworkItems}<span className="text-muted-foreground font-normal"> / {totalHomeworkItems}</span>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export { CourseProgress };
