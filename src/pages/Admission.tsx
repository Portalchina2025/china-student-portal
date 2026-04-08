import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { BookOpen, GraduationCap } from 'lucide-react';

import { useAuth } from '@entities/session';
import {
  useLesson,
  useModulesWithProgress,
} from '@entities/admission';
import type { ModuleWithProgress } from '@entities/admission';
import { STUDENT_HOMEWORK_FOCUS } from '@shared/lib/homeworkLinks';
import {
  CourseProgress,
  LessonDetails,
  ModulesList,
} from '@widgets/admission';
import type { LessonNavAction } from '@widgets/admission';

const ModuleOverview: React.FC<{
  module: ModuleWithProgress | null;
  onGoToFirstLesson?: () => void;
}> = ({ module, onGoToFirstLesson }) => {
  if (!module) return null;

  const progressPct = module.totalLessons > 0
    ? Math.round((module.completedLessons / module.totalLessons) * 100)
    : 0;
  const firstLesson = module.lessons?.[0];

  return (
    <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b flex items-center gap-2">
        <BookOpen className="h-5 w-5 text-accent" />
        <h3 className="text-base font-semibold">{module.name}</h3>
      </div>
      <div className="p-5 space-y-4">
        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">
            Прогресс: {module.completedLessons} из {module.totalLessons} уроков
          </span>
          <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-accent transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-sm font-medium">{progressPct}%</span>
        </div>

        {module.goal && (
          <div>
            <h4 className="text-sm font-medium mb-1">Цель модуля</h4>
            <p className="text-sm text-muted-foreground leading-relaxed">{module.goal}</p>
          </div>
        )}

        {module.description && (
          <div>
            <h4 className="text-sm font-medium mb-1">Описание</h4>
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{module.description}</p>
          </div>
        )}

        {!module.goal && !module.description && (
          <p className="text-sm text-muted-foreground">
            Выберите урок из списка, чтобы начать обучение.
          </p>
        )}

        {firstLesson && onGoToFirstLesson && (
          <button
            type="button"
            onClick={onGoToFirstLesson}
            className="w-full rounded-xl py-3 text-sm font-semibold text-white bg-gradient-to-r from-indigo-500 to-accent shadow-sm hover:shadow-md hover:brightness-105 transition-all"
          >
            Перейти к первому уроку
          </button>
        )}
      </div>
    </div>
  );
};

export default function Admission() {
  const { user } = useAuth();
  const { studentId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const effectiveStudentId = studentId || user?.id;

  const storageKey = `admission_lesson_${effectiveStudentId}`;
  const requestedLessonId = searchParams.get('lessonId');
  const requestedHomeworkItemId = searchParams.get('homeworkItemId');
  const shouldFocusHomework = searchParams.get('focus') === STUDENT_HOMEWORK_FOCUS;

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(
    () => requestedLessonId || localStorage.getItem(storageKey)
  );
  const [showModuleOverview, setShowModuleOverview] = useState<string | null>(null);

  const selectLesson = (id: string) => {
    setSelectedLessonId(id);
    setShowModuleOverview(null);
    localStorage.setItem(storageKey, id);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('lessonId', id);
      next.delete('homeworkItemId');
      next.delete('focus');
      return next;
    });
  };

  const selectModule = (moduleId: string) => {
    setShowModuleOverview(moduleId);
  };

  const {
    modules,
    courseProgress,
    isLoading: modulesLoading,
    submissions,
    progress,
  } = useModulesWithProgress(effectiveStudentId);

  const {
    data: selectedLesson,
    isLoading: lessonLoading,
  } = useLesson(selectedLessonId);

  const highlightedHomeworkItemId = useMemo(() => {
    if (!requestedHomeworkItemId || !shouldFocusHomework || !selectedLesson?.homework_items?.length) {
      return null;
    }

    return selectedLesson.homework_items.some((item) => item.id === requestedHomeworkItemId)
      ? requestedHomeworkItemId
      : null;
  }, [requestedHomeworkItemId, selectedLesson, shouldFocusHomework]);

  useEffect(() => {
    if (modules.length === 0) return;

    const allLessonIds = modules.flatMap((m) => (m.lessons || []).map((l) => l.id));
    const lessonFromHomeworkItem = requestedHomeworkItemId
      ? modules
          .flatMap((module) => module.lessons || [])
          .find((lesson) =>
            (lesson.homework_items || []).some((item: { id: string }) => item.id === requestedHomeworkItemId)
          )?.id
      : null;

    const preferredLessonId = requestedLessonId || lessonFromHomeworkItem;
    const fallbackLessonId = modules[0]?.lessons?.[0]?.id || null;
    const nextLessonId =
      preferredLessonId && allLessonIds.includes(preferredLessonId)
        ? preferredLessonId
        : selectedLessonId && allLessonIds.includes(selectedLessonId)
          ? selectedLessonId
          : fallbackLessonId;

    if (!nextLessonId) return;

    if (nextLessonId !== selectedLessonId) {
      setSelectedLessonId(nextLessonId);
      localStorage.setItem(storageKey, nextLessonId);
    }

    if (!requestedLessonId && lessonFromHomeworkItem) {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        next.set('lessonId', lessonFromHomeworkItem);
        return next;
      });
    }
  }, [modules, requestedLessonId, requestedHomeworkItemId, selectedLessonId, setSearchParams, storageKey]);

  const completedLessonIds = modules
    .flatMap((m) => m.lessons || [])
    .filter((lesson) => {
      if (progress?.some((p) => p.lesson_id === lesson.id && p.is_completed)) return true;

      const hwItems = lesson.homework_items || [];
      if (hwItems.length === 0) return false;

      return hwItems.every((hi: { id: string }) =>
        (submissions || []).some(
          (s) => s.homework_item_id === hi.id && s.status === 'approved'
        )
      );
    })
    .map((l) => l.id);

  const unlockedLessonIds = useMemo(() => {
    const allLessons = modules.flatMap((m) => m.lessons || []);
    const unlocked: string[] = [];
    for (const lesson of allLessons) {
      unlocked.push(lesson.id);
      if (!completedLessonIds.includes(lesson.id)) break;
    }
    return unlocked;
  }, [modules, completedLessonIds]);

  const navAction = useMemo((): LessonNavAction | null => {
    if (!selectedLessonId || showModuleOverview) return null;
    const allLessons = modules.flatMap((m, mi) =>
      (m.lessons || []).map((l, li) => ({ lesson: l, moduleIndex: mi, lessonIndex: li }))
    );
    const currentIdx = allLessons.findIndex((x) => x.lesson.id === selectedLessonId);
    if (currentIdx === -1) return null;

    const current = allLessons[currentIdx];
    const nextInList = allLessons[currentIdx + 1];

    if (!nextInList) {
      return { type: 'finish_course' };
    }

    if (nextInList.moduleIndex !== current.moduleIndex) {
      return { type: 'next_module', moduleName: modules[nextInList.moduleIndex].name };
    }

    return { type: 'next_lesson', lessonName: nextInList.lesson.name };
  }, [modules, selectedLessonId, showModuleOverview]);

  const handleNavAction = () => {
    if (!selectedLessonId || !navAction) return;

    if (navAction.type === 'finish_course') {
      return;
    }

    const allLessonsFlat = modules.flatMap((m) => m.lessons || []);
    const currentIdx = allLessonsFlat.findIndex((l) => l.id === selectedLessonId);
    if (currentIdx === -1) return;

    const nextLesson = allLessonsFlat[currentIdx + 1];
    if (nextLesson) {
      selectLesson(nextLesson.id);
    }
  };

  if (modulesLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Загрузка курса...</p>
        </div>
      </div>
    );
  }

  if (modules.length === 0) {
    return (
      <div className="max-w-[1200px] mx-auto">
        <header className="flex items-baseline justify-between mb-4">
          <div>
            <h1 className="text-xl font-semibold text-foreground">Поступление</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Курс подготовки к поступлению в китайский университет
            </p>
          </div>
        </header>
        <div className="bg-card rounded-2xl border p-12 text-center shadow-sm">
          <GraduationCap className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold mb-2">Курс еще не настроен</h2>
          <p className="text-muted-foreground">
            Материалы курса скоро будут добавлены. Пожалуйста, проверьте позже.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex items-baseline justify-between">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Поступление</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Курс подготовки к поступлению в китайский университет
          </p>
        </div>
      </header>

      {/* Course progress */}
      <CourseProgress progress={courseProgress} />

      {/* Main content - 2 column grid matching mockup proportions */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_2fr] gap-4">
        <ModulesList
          modules={modules}
          selectedLessonId={showModuleOverview ? null : selectedLessonId}
          onSelectLesson={selectLesson}
          onSelectModule={selectModule}
          submissions={submissions}
          completedLessonIds={completedLessonIds}
        />

        <div className="min-w-0">
          {showModuleOverview ? (
            <ModuleOverview
              module={modules.find((m) => m.id === showModuleOverview) || null}
              onGoToFirstLesson={() => {
                const mod = modules.find((m) => m.id === showModuleOverview);
                const first = mod?.lessons?.[0];
                if (first) selectLesson(first.id);
              }}
            />
          ) : (
            <LessonDetails
              lesson={selectedLesson || null}
              isLoading={lessonLoading}
              studentId={effectiveStudentId}
              completedLessonIds={completedLessonIds}
              highlightHomeworkItemId={highlightedHomeworkItemId}
              shouldFocusHomework={shouldFocusHomework}
              navAction={navAction}
              onNavAction={handleNavAction}
              isLocked={!!selectedLessonId && !unlockedLessonIds.includes(selectedLessonId)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
