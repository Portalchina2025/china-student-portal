import { FC, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  EyeOff,
  GraduationCap,
  GripVertical,
  PlayCircle,
  Plus,
} from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';

import { cn } from '@shared/lib/utils';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { Card } from '@shared/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@shared/ui/tabs';

import type { AdmissionLesson, AdmissionModule } from '@entities/admission';
import {
  ADMIN_ADMISSION_QUERY_KEYS,
  useAdminLesson,
  useAdminModules,
  useAdminSubmissions,
  useAdminUploadHomework,
  useCreateHomeworkItem,
  useCreateLesson,
  useCreateModule,
  useDeleteHomeworkItem,
  useDeleteLesson,
  useDeleteMaterial,
  useDeleteModule,
  useDownloadAdminMaterial,
  useDownloadSubmissionFile,
  useHomeworkStats,
  useReorderHomeworkItems,
  useReorderLessons,
  useReorderMaterials,
  useReorderModules,
  useReviewSubmission,
  useUpdateHomeworkItem,
  useUpdateLesson,
  useUpdateMaterial,
  useUpdateModule,
  useUploadMaterial,
  useViewSubmissionFile,
} from '@entities/admission/hooks/useAdminAdmission';
import {
  AdminHomeworkItemsManager,
  AdminLessonForm,
  AdminMaterialsManager,
  AdminModuleForm,
  AdminSubmissionsReview,
} from '@widgets/admission';

// --- Sortable lesson item ---
interface SortableLessonItemProps {
  lesson: AdmissionLesson;
  isSelected: boolean;
  onSelect: () => void;
}

const SortableLessonItem: FC<SortableLessonItemProps> = ({ lesson, isSelected, onSelect }) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: lesson.id,
    transition: null,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.85 : 1,
    ...(isDragging && { minHeight: 40, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }),
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center gap-2 p-2 pl-6 cursor-pointer hover:bg-muted/50 transition-colors border-b last:border-b-0',
        isSelected && 'bg-primary/10'
      )}
      onClick={onSelect}
    >
      <button
        className="cursor-grab active:cursor-grabbing p-0.5 text-muted-foreground hover:text-foreground touch-none"
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>
      <PlayCircle className="h-4 w-4 text-muted-foreground flex-shrink-0" />
      <span className="text-sm flex-1 min-w-0">{lesson.name}</span>
      {!lesson.is_visible && (
        <EyeOff className="h-3 w-3 text-gray-400 flex-shrink-0" />
      )}
    </div>
  );
};

// --- Sortable module item ---
interface SortableModuleItemProps {
  module: AdmissionModule;
  isSelected: boolean;
  isExpanded: boolean;
  selectedLessonId: string | null;
  onToggle: () => void;
  onSelect: () => void;
  onSelectLesson: (lesson: AdmissionLesson) => void;
  onAddLesson: () => void;
  onLessonDragEnd: (event: DragEndEvent) => void;
  sensors: ReturnType<typeof useSensors>;
}

const SortableModuleItem: FC<SortableModuleItemProps> = ({
  module,
  isSelected,
  isExpanded,
  selectedLessonId,
  onToggle,
  onSelect,
  onSelectLesson,
  onAddLesson,
  onLessonDragEnd,
  sensors,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: module.id,
    transition: null,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.85 : 1,
    ...(isDragging && { minHeight: 72, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }),
  };

  return (
    <div ref={setNodeRef} style={style} className="border rounded-lg overflow-hidden">
      <div
        className={cn(
          'flex items-center gap-2 p-3 cursor-pointer hover:bg-muted/50 transition-colors',
          isSelected && 'bg-primary/10'
        )}
        onClick={onSelect}
      >
        <button
          className="cursor-grab active:cursor-grabbing p-0.5 text-muted-foreground hover:text-foreground touch-none"
          {...attributes}
          {...listeners}
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="h-4 w-4" />
        </button>

        {isExpanded ? (
          <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
        ) : (
          <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium">{module.name}</span>
            {!module.is_visible && (
              <EyeOff className="h-4 w-4 text-gray-400 flex-shrink-0" />
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {module.lessons?.length || 0} уроков
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2"
          onClick={(e) => {
            e.stopPropagation();
            onAddLesson();
          }}
          title="Добавить урок"
        >
          <Plus className="h-3 w-3" />
        </Button>
      </div>

      {isExpanded && module.lessons && module.lessons.length > 0 && (
        <div className="border-t bg-muted/30">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            modifiers={[restrictToVerticalAxis]}
            onDragEnd={onLessonDragEnd}
          >
            <SortableContext
              items={module.lessons.map((l) => l.id)}
              strategy={verticalListSortingStrategy}
            >
              {module.lessons.map((lesson) => (
                <SortableLessonItem
                  key={lesson.id}
                  lesson={lesson}
                  isSelected={selectedLessonId === lesson.id}
                  onSelect={() => onSelectLesson(lesson)}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      )}
    </div>
  );
};

type EditMode = 'module' | 'lesson' | null;

interface EditState {
  mode: EditMode;
  moduleId: string | null;
  lessonId: string | null;
  isNew: boolean;
}

export default function AdmissionManagement() {
  const [searchParams, setSearchParams] = useSearchParams();
  const getInitialStatusFilter = (): string => {
    return searchParams.get('status') || 'all';
  };

  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'homework' || searchParams.get('submissionId')
      ? 'homework'
      : 'structure'
  );
  const [statusFilter, setStatusFilter] = useState(getInitialStatusFilter);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [editState, setEditState] = useState<EditState>({
    mode: null,
    moduleId: null,
    lessonId: null,
    isNew: false,
  });
  const selectedSubmissionId = searchParams.get('submissionId');

  const updateSearchState = (updates: Record<string, string | null>) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);

      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === '') {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      });

      return next;
    });
  };

  useEffect(() => {
    const tab = searchParams.get('tab');
    const status = searchParams.get('status');
    const submissionId = searchParams.get('submissionId');

    setActiveTab(tab === 'homework' || submissionId ? 'homework' : 'structure');
    setStatusFilter(status || 'all');
  }, [searchParams]);

  // Запросы данных
  const { data: modules, isLoading: modulesLoading, refetch: refetchModules } = useAdminModules();
  const { data: selectedLesson, isLoading: lessonLoading } = useAdminLesson(editState.lessonId);
  const { data: submissions, isLoading: submissionsLoading, refetch: refetchSubmissions } = useAdminSubmissions(
    statusFilter === 'all' ? undefined : statusFilter
  );
  const { data: stats } = useHomeworkStats();

  // Мутации модулей
  const createModuleMutation = useCreateModule();
  const updateModuleMutation = useUpdateModule();
  const deleteModuleMutation = useDeleteModule();
  const reorderModulesMutation = useReorderModules();

  // Мутации уроков
  const createLessonMutation = useCreateLesson();
  const updateLessonMutation = useUpdateLesson();
  const deleteLessonMutation = useDeleteLesson();
  const reorderLessonsMutation = useReorderLessons();

  // Мутации материалов
  const uploadMaterialMutation = useUploadMaterial();
  const updateMaterialMutation = useUpdateMaterial();
  const deleteMaterialMutation = useDeleteMaterial();
  const downloadMaterialMutation = useDownloadAdminMaterial();
  const reorderMaterialsMutation = useReorderMaterials();

  // Мутации пунктов ДЗ
  const createHomeworkItemMutation = useCreateHomeworkItem();
  const updateHomeworkItemMutation = useUpdateHomeworkItem();
  const deleteHomeworkItemMutation = useDeleteHomeworkItem();
  const reorderHomeworkItemsMutation = useReorderHomeworkItems();

  // Мутации проверки ДЗ
  const reviewSubmissionMutation = useReviewSubmission();
  const downloadSubmissionMutation = useDownloadSubmissionFile();
  const viewSubmissionMutation = useViewSubmissionFile();
  const adminUploadMutation = useAdminUploadHomework();

  // Обработчики модулей
  const toggleModule = (moduleId: string) => {
    const newExpanded = new Set(expandedModules);
    if (newExpanded.has(moduleId)) {
      newExpanded.delete(moduleId);
    } else {
      newExpanded.add(moduleId);
    }
    setExpandedModules(newExpanded);
  };

  const selectModule = (module: AdmissionModule) => {
    setExpandedModules(new Set([module.id]));
    setEditState({
      mode: 'module',
      moduleId: module.id,
      lessonId: null,
      isNew: false,
    });
  };

  const selectLesson = (lesson: AdmissionLesson, moduleId: string) => {
    setEditState({
      mode: 'lesson',
      moduleId,
      lessonId: lesson.id,
      isNew: false,
    });
  };

  const startNewModule = () => {
    setEditState({
      mode: 'module',
      moduleId: null,
      lessonId: null,
      isNew: true,
    });
  };

  const startNewLesson = (moduleId: string) => {
    setEditState({
      mode: 'lesson',
      moduleId,
      lessonId: null,
      isNew: true,
    });
    // Раскрываем модуль
    setExpandedModules((prev) => new Set([...prev, moduleId]));
  };

  const handleSaveModule = (data: Pick<AdmissionModule, 'name' | 'description' | 'goal'>) => {
    if (editState.isNew) {
      createModuleMutation.mutate(data, {
        onSuccess: () => {
          setEditState({ mode: null, moduleId: null, lessonId: null, isNew: false });
        },
      });
    } else if (editState.moduleId) {
      updateModuleMutation.mutate({ id: editState.moduleId, data });
    }
  };

  const handleToggleModuleVisibility = (id: string, isVisible: boolean) => {
    updateModuleMutation.mutate({ id, data: { is_visible: isVisible } });
  };

  const handleDeleteModule = (id: string) => {
    deleteModuleMutation.mutate(id, {
      onSuccess: () => {
        setEditState({ mode: null, moduleId: null, lessonId: null, isNew: false });
      },
    });
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleModuleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !modules) return;

    const oldIndex = modules.findIndex((m) => m.id === active.id);
    const newIndex = modules.findIndex((m) => m.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = [...modules];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);

    reorderModulesMutation.mutate(
      reordered.map((m, i) => ({ id: m.id, order_num: i }))
    );
  };

  const handleLessonDragEnd = (moduleId: string) => (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const module = modules?.find((m) => m.id === moduleId);
    if (!module?.lessons) return;

    const lessons = module.lessons;
    const oldIndex = lessons.findIndex((l) => l.id === active.id);
    const newIndex = lessons.findIndex((l) => l.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = [...lessons];
    const [moved] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, moved);

    reorderLessonsMutation.mutate(
      reordered.map((l, i) => ({ id: l.id, order_num: i }))
    );
  };

  // Обработчики уроков
  const handleSaveLesson = (
    data: Pick<
      AdmissionLesson,
      'module_id' | 'name' | 'description' | 'video_url' | 'duration_minutes' | 'homework_duration_minutes'
    >
  ) => {
    createLessonMutation.mutate(data, {
      onSuccess: () => {
        setEditState({ mode: null, moduleId: null, lessonId: null, isNew: false });
      },
    });
  };

  const handleUpdateLesson = (
    id: string,
    data: Partial<
      Pick<
        AdmissionLesson,
        'name' | 'description' | 'video_url' | 'duration_minutes' | 'homework_duration_minutes' | 'is_visible'
      >
    >
  ) => {
    updateLessonMutation.mutate({ id, data });
  };

  const handleDeleteLesson = (id: string) => {
    deleteLessonMutation.mutate(id, {
      onSuccess: () => {
        setEditState({ mode: null, moduleId: null, lessonId: null, isNew: false });
      },
    });
  };

  // Получение выбранного модуля для формы
  const selectedModule = editState.moduleId
    ? modules?.find((m) => m.id === editState.moduleId)
    : null;

  const selectedModuleForLesson = editState.mode === 'lesson' && editState.moduleId
    ? modules?.find((m) => m.id === editState.moduleId)
    : null;

  return (
    <div className="space-y-6">
      {/* Заголовок */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <GraduationCap className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">Управление разделом "Поступление"</h1>
            <p className="text-muted-foreground">Модули, уроки, материалы и домашние задания</p>
          </div>
        </div>
      </div>

      {/* Табы */}
      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          setActiveTab(value);

          if (value === 'homework') {
            updateSearchState({
              tab: 'homework',
              status: statusFilter === 'all' ? null : statusFilter,
            });
            return;
          }

          updateSearchState({
            tab: null,
            status: null,
            submissionId: null,
          });
        }}
      >
        <TabsList className="grid w-[400px] grid-cols-2">
          <TabsTrigger value="structure" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Структура курса
          </TabsTrigger>
          <TabsTrigger value="homework" className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4" />
            Проверка ДЗ
            {stats?.pending_review ? (
              <Badge variant="destructive" className="ml-1">
                {stats.pending_review}
              </Badge>
            ) : null}
          </TabsTrigger>
        </TabsList>

        {/* Структура курса */}
        <TabsContent value="structure" className="mt-6">
          <div className="grid grid-cols-12 gap-6">
            {/* Левая колонка - список модулей */}
            <div className="col-span-5">
              <Card className="p-4">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-semibold">Модули и уроки</h2>
                  <Button size="sm" onClick={startNewModule}>
                    <Plus className="h-4 w-4 mr-1" />
                    Модуль
                  </Button>
                </div>

                {modulesLoading ? (
                  <div className="text-center py-8 text-muted-foreground">Загрузка...</div>
                ) : !modules?.length ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <BookOpen className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Модули не созданы</p>
                    <p className="text-sm">Нажмите "Модуль" для создания первого модуля</p>
                  </div>
                ) : (
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    modifiers={[restrictToVerticalAxis]}
                    onDragEnd={handleModuleDragEnd}
                  >
                    <SortableContext
                      items={modules.map((m) => m.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="space-y-2">
                        {modules.map((module) => (
                          <SortableModuleItem
                            key={module.id}
                            module={module}
                            isSelected={editState.mode === 'module' && editState.moduleId === module.id}
                            isExpanded={expandedModules.has(module.id)}
                            selectedLessonId={editState.mode === 'lesson' ? editState.lessonId : null}
                            onToggle={() => toggleModule(module.id)}
                            onSelect={() => selectModule(module)}
                            onSelectLesson={(lesson) => selectLesson(lesson, module.id)}
                            onAddLesson={() => startNewLesson(module.id)}
                            onLessonDragEnd={handleLessonDragEnd(module.id)}
                            sensors={sensors}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                )}
              </Card>
            </div>

            {/* Правая колонка - форма редактирования */}
            <div className="col-span-7 space-y-4">
              {!editState.mode ? (
                <Card className="p-8 text-center text-muted-foreground">
                  <BookOpen className="h-16 w-16 mx-auto mb-4 opacity-50" />
                  <h3 className="text-lg font-medium mb-2">Выберите элемент для редактирования</h3>
                  <p className="text-sm">
                    Выберите модуль или урок слева, либо создайте новый модуль
                  </p>
                </Card>
              ) : editState.mode === 'module' ? (
                <AdminModuleForm
                  module={editState.isNew ? null : selectedModule || null}
                  onSave={handleSaveModule}
                  onToggleVisibility={handleToggleModuleVisibility}
                  onDelete={handleDeleteModule}
                  isLoading={createModuleMutation.isPending || updateModuleMutation.isPending}
                />
              ) : editState.mode === 'lesson' ? (
                <>
                  <AdminLessonForm
                    lesson={editState.isNew ? null : selectedLesson || null}
                    moduleId={editState.moduleId || ''}
                    moduleName={selectedModuleForLesson?.name || ''}
                    onSave={handleSaveLesson}
                    onUpdate={handleUpdateLesson}
                    onDelete={handleDeleteLesson}
                    isLoading={
                      createLessonMutation.isPending ||
                      updateLessonMutation.isPending ||
                      lessonLoading
                    }
                  />

                  {/* Материалы и ДЗ только для существующего урока */}
                  {!editState.isNew && selectedLesson && (
                    <>
                      <AdminMaterialsManager
                        materials={selectedLesson.materials || []}
                        lessonId={selectedLesson.id}
                        onUpload={(file, data) =>
                          uploadMaterialMutation.mutate({
                            lessonId: selectedLesson.id,
                            file,
                            data,
                          })
                        }
                        onUpdate={(id, data) =>
                          updateMaterialMutation.mutate({
                            id,
                            lessonId: selectedLesson.id,
                            data,
                          })
                        }
                        onDelete={(id) =>
                          deleteMaterialMutation.mutate({
                            id,
                            lessonId: selectedLesson.id,
                          })
                        }
                        onDownload={(bucket, key) =>
                          downloadMaterialMutation.mutate({ bucket, key })
                        }
                        onReorder={(materials) =>
                          reorderMaterialsMutation.mutate({
                            materials,
                            lessonId: selectedLesson.id,
                          })
                        }
                        isLoading={uploadMaterialMutation.isPending || deleteMaterialMutation.isPending || updateMaterialMutation.isPending}
                      />

                      <AdminHomeworkItemsManager
                        items={selectedLesson.homework_items || []}
                        lessonId={selectedLesson.id}
                        onCreate={(data) => createHomeworkItemMutation.mutate(data)}
                        onUpdate={(id, data) =>
                          updateHomeworkItemMutation.mutate({
                            id,
                            lessonId: selectedLesson.id,
                            data,
                          })
                        }
                        onDelete={(id) =>
                          deleteHomeworkItemMutation.mutate({
                            id,
                            lessonId: selectedLesson.id,
                          })
                        }
                        onReorder={(items) =>
                          reorderHomeworkItemsMutation.mutate({
                            items,
                            lessonId: selectedLesson.id,
                          })
                        }
                        isLoading={
                          createHomeworkItemMutation.isPending ||
                          updateHomeworkItemMutation.isPending ||
                          deleteHomeworkItemMutation.isPending
                        }
                      />
                    </>
                  )}
                </>
              ) : null}
            </div>
          </div>
        </TabsContent>

        {/* Проверка ДЗ */}
        <TabsContent value="homework" className="mt-6">
          <AdminSubmissionsReview
            submissions={submissions || []}
            statusFilter={statusFilter}
            selectedSubmissionId={selectedSubmissionId}
            onStatusFilterChange={(status) => {
              setStatusFilter(status);
              updateSearchState({
                tab: 'homework',
                status: status === 'all' ? null : status,
                submissionId: null,
              });
            }}
            onOpenSubmission={(submissionId) => {
              updateSearchState({
                tab: 'homework',
                status: statusFilter,
                submissionId,
              });
            }}
            onCloseSubmission={() => {
              updateSearchState({ submissionId: null });
            }}
            onReview={async ({ id, status, comment, emailContext }) => {
              await reviewSubmissionMutation.mutateAsync({
                id,
                status,
                admin_comment: comment,
                emailContext,
              });
            }}
            onDownload={(bucket, key) => downloadSubmissionMutation.mutate({ bucket, key })}
            onView={(bucket, key) => viewSubmissionMutation.mutate({ bucket, key })}
            onAdminUpload={async (studentId, homeworkItemId, file) => {
              await adminUploadMutation.mutateAsync({ studentId, homeworkItemId, file });
            }}
            onRefresh={() => refetchSubmissions()}
            isLoading={submissionsLoading}
            isReviewing={reviewSubmissionMutation.isPending}
            stats={stats}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
