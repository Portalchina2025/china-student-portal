import { FC } from 'react';
import { BookOpen, Check, ChevronDown, ChevronRight } from 'lucide-react';

import { cn } from '@shared/lib/utils';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@shared/ui/accordion';
import { Badge } from '@shared/ui/badge';
import { Card } from '@shared/ui/card';
import { ScrollArea } from '@shared/ui/scroll-area';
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
  submissions?: StudentHomeworkSubmission[];
  completedLessonIds?: string[];
}

const ModulesList: FC<ModulesListProps> = ({
  modules,
  selectedLessonId,
  onSelectLesson,
  submissions = [],
  completedLessonIds = [],
}) => {
  // Находим модуль выбранного урока для автоматического раскрытия
  const selectedModuleId = modules.find((m) =>
    m.lessons?.some((l: AdmissionLesson) => l.id === selectedLessonId)
  )?.id;

  const getLessonStatus = (lesson: AdmissionLesson): HomeworkStatus => {
    const lessonHomeworkItems = lesson.homework_items || [];
    return getLessonHomeworkStatus(lessonHomeworkItems, submissions);
  };

  return (
    <Card className="h-full">
      <div className="p-4 border-b flex items-center justify-between">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-accent" />
          Модули курса
        </h2>
        <span className="text-sm text-muted-foreground">
          {modules.length} {modules.length === 1 ? 'модуль' : modules.length < 5 ? 'модуля' : 'модулей'}
        </span>
      </div>
      <ScrollArea className="h-[calc(100vh-280px)]">
        <div className="p-2">
          <Accordion
            type="single"
            collapsible
            defaultValue={selectedModuleId}
            className="space-y-2"
          >
            {modules.map((module, moduleIndex) => (
              <AccordionItem
                key={module.id}
                value={module.id}
                className="border rounded-lg overflow-hidden"
              >
                <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-muted/50">
                  <div className="flex flex-col items-start gap-1 text-left flex-1 mr-2">
                    <span className="text-sm font-medium">
                      Модуль {moduleIndex + 1}. {module.name}
                    </span>
                    <div className="w-full space-y-1">
                      <span className="text-xs text-muted-foreground">
                        {module.completedLessons}/{module.totalLessons} уроков сдано
                      </span>
                      {/* Прогресс-бар */}
                      <div className="w-full h-1 bg-muted rounded-full overflow-hidden">
                        <div
                          className="h-full bg-accent rounded-full transition-all"
                          style={{
                            width: module.totalLessons > 0
                              ? `${(module.completedLessons / module.totalLessons) * 100}%`
                              : '0%',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-0">
                  <div className="border-t">
                    {(module.lessons || []).map((lesson: AdmissionLesson, lessonIndex: number) => {
                      const isSelected = lesson.id === selectedLessonId;
                      const isCompleted = completedLessonIds.includes(lesson.id);
                      const status = getLessonStatus(lesson);
                      const statusInfo = getHomeworkStatusInfo(status);

                      return (
                        <button
                          key={lesson.id}
                          onClick={() => onSelectLesson(lesson.id)}
                          className={cn(
                            'w-full px-4 py-3 text-left flex items-center gap-3 transition-colors border-b last:border-b-0',
                            isSelected
                              ? 'bg-accent/10 border-l-2 border-l-accent'
                              : 'hover:bg-muted/50'
                          )}
                        >
                          <div
                            className={cn(
                              'w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0',
                              isCompleted
                                ? 'bg-green-100 text-green-600'
                                : 'bg-muted text-muted-foreground'
                            )}
                          >
                            {isCompleted ? (
                              <Check className="h-4 w-4" />
                            ) : (
                              lessonIndex + 1
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p
                              className={cn(
                                'text-sm break-words',
                                isSelected && 'font-medium'
                              )}
                            >
                              {lesson.name}
                            </p>
                            {lesson.homework_items && lesson.homework_items.length > 0 && (
                              <Badge
                                variant="outline"
                                className={cn(
                                  'mt-1 text-xs',
                                  statusInfo.bgColor,
                                  statusInfo.color,
                                  statusInfo.borderColor
                                )}
                              >
                                {statusInfo.label}
                              </Badge>
                            )}
                          </div>
                          {isSelected && (
                            <ChevronRight className="h-4 w-4 text-accent flex-shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </ScrollArea>
    </Card>
  );
};

export { ModulesList };
