import { FC, useEffect, useState } from 'react';
import { BookOpen, Check, ChevronRight } from 'lucide-react';

import { cn } from '@shared/lib/utils';
import type {
  AdmissionLesson,
  HomeworkStatus,
  ModuleWithProgress,
  StudentHomeworkSubmission,
} from '@entities/admission';
import {
  getHomeworkStatusInfo,
  getLessonHomeworkStatus,
} from '@entities/admission';

interface ModulesListProps {
  modules: ModuleWithProgress[];
  selectedLessonId: string | null;
  onSelectLesson: (lessonId: string) => void;
  onSelectModule?: (moduleId: string) => void;
  submissions?: StudentHomeworkSubmission[];
  completedLessonIds?: string[];
}

const statusDotColors: Record<HomeworkStatus, string> = {
  not_uploaded: 'bg-gray-400',
  pending_review: 'bg-orange-500',
  needs_revision: 'bg-red-500',
  approved: 'bg-green-500',
};

const ModulesList: FC<ModulesListProps> = ({
  modules,
  selectedLessonId,
  onSelectLesson,
  onSelectModule,
  submissions = [],
  completedLessonIds = [],
}) => {
  const selectedModuleId = modules.find((m) =>
    m.lessons?.some((l: AdmissionLesson) => l.id === selectedLessonId)
  )?.id;

  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(selectedModuleId || modules[0]?.id || null);

  useEffect(() => {
    if (selectedModuleId && selectedModuleId !== expandedModuleId) {
      setExpandedModuleId(selectedModuleId);
    }
  }, [expandedModuleId, selectedModuleId]);

  const getLessonStatus = (lesson: AdmissionLesson): HomeworkStatus => {
    return getLessonHomeworkStatus(lesson.homework_items || [], submissions);
  };

  const openModule = (moduleId: string) => {
    setExpandedModuleId(moduleId);
    onSelectModule?.(moduleId);
  };

  return (
    <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
      <div className="p-4 border-b flex items-center justify-between">
        <h2 className="text-base font-semibold flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-accent" />
          Модули курса
        </h2>
        <span className="text-xs text-muted-foreground">
          {modules.length} {modules.length === 1 ? 'модуль' : modules.length < 5 ? 'модуля' : 'модулей'}
        </span>
      </div>
      <div className="p-2 space-y-2">
          {modules.map((module, moduleIndex) => {
            const isExpanded = expandedModuleId === module.id;
            const progressPct = module.totalLessons > 0
              ? Math.round((module.completedLessons / module.totalLessons) * 100)
              : 0;

            return (
              <div
                key={module.id}
                className={cn(
                  'rounded-[14px] border transition-all duration-150 overflow-hidden',
                  isExpanded
                    ? 'bg-accent/[0.03] border-accent/20 shadow-sm'
                    : 'hover:bg-accent/[0.04] hover:shadow-sm'
                )}
              >
                {/* Module header */}
                <button
                  onClick={() => openModule(module.id)}
                  className="w-full px-4 py-3 text-left flex items-center gap-3"
                >
                  <ChevronRight
                    className={cn(
                      'h-4 w-4 text-muted-foreground transition-transform flex-shrink-0',
                      isExpanded && 'rotate-90'
                    )}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">
                      Модуль {moduleIndex + 1}. {module.name}
                    </p>
                    <div className="flex items-center gap-3 mt-1.5">
                      <span className="text-xs text-muted-foreground">
                        {module.completedLessons}/{module.totalLessons} уроков сдано
                      </span>
                    </div>
                    {/* Progress bar */}
                    <div className="mt-1.5 h-[5px] rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-accent transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>
                </button>

                {/* Lessons list */}
                {isExpanded && (
                  <div className="border-t border-border/50 mx-2 mb-2">
                    <div className="py-1 space-y-0.5">
                      {(module.lessons || []).map((lesson: AdmissionLesson, lessonIndex: number) => {
                        const isSelected = lesson.id === selectedLessonId;
                        const isCompleted = completedLessonIds.includes(lesson.id);
                        const status = getLessonStatus(lesson);
                        const statusInfo = getHomeworkStatusInfo(status);
                        const hasHomework = lesson.homework_items && lesson.homework_items.length > 0;

                        return (
                          <button
                            key={lesson.id}
                            onClick={() => onSelectLesson(lesson.id)}
                            className={cn(
                              'w-full px-3 py-2.5 text-left flex items-center gap-2.5 rounded-[10px] transition-colors',
                              isSelected
                                ? 'bg-accent/[0.12]'
                                : 'hover:bg-accent/[0.06]'
                            )}
                          >
                            <div
                              className={cn(
                                'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-medium flex-shrink-0',
                                isCompleted
                                  ? 'bg-green-100 text-green-600'
                                  : isSelected
                                    ? 'bg-accent/20 text-accent'
                                    : 'bg-muted text-muted-foreground'
                              )}
                            >
                              {isCompleted ? <Check className="h-3.5 w-3.5" /> : lessonIndex + 1}
                            </div>
                            <span
                              className={cn(
                                'text-sm flex-1 min-w-0',
                                isSelected && 'font-medium'
                              )}
                            >
                              {lesson.name}
                            </span>
                            {hasHomework ? (
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] border flex-shrink-0',
                                  statusInfo.bgColor,
                                  statusInfo.color,
                                  statusInfo.borderColor
                                )}
                              >
                                <span className={cn('w-2 h-2 rounded-full', statusDotColors[status])} />
                                {statusInfo.label}
                              </span>
                            ) : !isCompleted ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] border border-gray-300 bg-gray-100 text-gray-600 flex-shrink-0">
                                <span className="w-2 h-2 rounded-full bg-gray-400" />
                                Не начато
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
    </div>
  );
};

export { ModulesList };
