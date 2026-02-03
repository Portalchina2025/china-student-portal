import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';

import { useAuth } from '@entities/session';
import {
  useLesson,
  useModulesWithProgress,
} from '@entities/admission';
import {
  CourseProgress,
  LessonDetails,
  ModulesList,
} from '@widgets/admission';

export default function Admission() {
  const { user } = useAuth();
  const { studentId } = useParams();
  const effectiveStudentId = studentId || user?.id;
  const isAdminView = !!studentId;

  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  const {
    modules,
    courseProgress,
    isLoading: modulesLoading,
    submissions,
  } = useModulesWithProgress(effectiveStudentId);

  const {
    data: selectedLesson,
    isLoading: lessonLoading,
  } = useLesson(selectedLessonId);

  // Автоматически выбираем первый урок при загрузке
  useEffect(() => {
    if (!selectedLessonId && modules.length > 0) {
      const firstModule = modules[0];
      const firstLesson = firstModule.lessons?.[0];
      if (firstLesson) {
        setSelectedLessonId(firstLesson.id);
      }
    }
  }, [modules, selectedLessonId]);

  // Получаем список ID завершенных уроков
  const completedLessonIds = modules
    .flatMap((m) => m.lessons || [])
    .filter((lesson) => {
      // Урок считается завершенным если все ДЗ утверждены
      const lessonSubmissions = (submissions || []).filter((s) =>
        lesson.homework_items?.some((hi: { id: string }) => hi.id === s.homework_item_id)
      );
      const allApproved =
        lesson.homework_items?.length > 0 &&
        lesson.homework_items.every((hi: { id: string }) =>
          lessonSubmissions.some(
            (s) => s.homework_item_id === hi.id && s.status === 'approved'
          )
        );
      return allApproved;
    })
    .map((l) => l.id);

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
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <GraduationCap className="h-8 w-8 text-accent" />
          <div>
            <h1 className="text-lg font-bold text-foreground">Поступление</h1>
            <p className="text-muted-foreground">Курс подготовки к поступлению в китайский университет</p>
          </div>
        </div>

        <div className="bg-card rounded-lg border p-12 text-center">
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
    <div className="max-w-6xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <GraduationCap className="h-8 w-8 text-accent" />
        <div>
          <h1 className="text-lg font-bold text-foreground">Поступление</h1>
          <p className="text-muted-foreground">Курс подготовки к поступлению в китайский университет</p>
        </div>
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-[350px,1fr] gap-4">
        {/* Left panel - Modules list */}
        <ModulesList
          modules={modules}
          selectedLessonId={selectedLessonId}
          onSelectLesson={setSelectedLessonId}
          submissions={submissions}
          completedLessonIds={completedLessonIds}
        />

        {/* Right panel - Lesson details */}
        <div className="space-y-4">
          <LessonDetails
            lesson={selectedLesson || null}
            isLoading={lessonLoading}
            studentId={effectiveStudentId}
            isAdminView={isAdminView}
          />
        </div>
      </div>

      {/* Course progress bar */}
      <CourseProgress progress={courseProgress} />
    </div>
  );
}
