import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  GraduationCap,
  PlayCircle,
  Plus,
} from 'lucide-react';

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
  useUpdateModule,
  useUploadMaterial,
} from '@entities/admission/hooks/useAdminAdmission';
import {
  AdminHomeworkItemsManager,
  AdminLessonForm,
  AdminMaterialsManager,
  AdminModuleForm,
  AdminSubmissionsReview,
} from '@widgets/admission';

type EditMode = 'module' | 'lesson' | null;

interface EditState {
  mode: EditMode;
  moduleId: string | null;
  lessonId: string | null;
  isNew: boolean;
}

export default function AdmissionManagement() {
  const [activeTab, setActiveTab] = useState('structure');
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [editState, setEditState] = useState<EditState>({
    mode: null,
    moduleId: null,
    lessonId: null,
    isNew: false,
  });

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

  const handleMoveModule = (index: number, direction: 'up' | 'down') => {
    if (!modules) return;
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= modules.length) return;

    const reordered = modules.map((m, i) => {
      if (i === index) return { id: m.id, order_num: modules[newIndex].order_num };
      if (i === newIndex) return { id: m.id, order_num: modules[index].order_num };
      return { id: m.id, order_num: m.order_num };
    });

    reorderModulesMutation.mutate(reordered);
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

  const handleMoveLesson = (moduleId: string, index: number, direction: 'up' | 'down') => {
    const module = modules?.find((m) => m.id === moduleId);
    if (!module?.lessons) return;
    const lessons = module.lessons;
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= lessons.length) return;

    const reordered = lessons.map((l, i) => {
      if (i === index) return { id: l.id, order_num: lessons[newIndex].order_num };
      if (i === newIndex) return { id: l.id, order_num: lessons[index].order_num };
      return { id: l.id, order_num: l.order_num };
    });

    reorderLessonsMutation.mutate(reordered);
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
      <Tabs value={activeTab} onValueChange={setActiveTab}>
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
                  <div className="space-y-2">
                    {modules.map((module, moduleIndex) => (
                      <div key={module.id} className="border rounded-lg overflow-hidden">
                        {/* Заголовок модуля */}
                        <div
                          className={`flex items-center gap-2 p-3 cursor-pointer hover:bg-muted/50 transition-colors ${
                            editState.mode === 'module' && editState.moduleId === module.id
                              ? 'bg-primary/10'
                              : ''
                          }`}
                        >
                          <div className="flex flex-col gap-0.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-5 w-5 p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveModule(moduleIndex, 'up');
                              }}
                              disabled={moduleIndex === 0}
                            >
                              <ArrowUp className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-5 w-5 p-0"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveModule(moduleIndex, 'down');
                              }}
                              disabled={moduleIndex === modules.length - 1}
                            >
                              <ArrowDown className="h-3 w-3" />
                            </Button>
                          </div>

                          <button
                            className="p-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleModule(module.id);
                            }}
                          >
                            {expandedModules.has(module.id) ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </button>

                          <div className="flex-1 min-w-0" onClick={() => selectModule(module)}>
                            <div className="flex items-center gap-2">
                              <span className="font-medium truncate">{module.name}</span>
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
                              startNewLesson(module.id);
                            }}
                            title="Добавить урок"
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>

                        {/* Уроки модуля */}
                        {expandedModules.has(module.id) && module.lessons && module.lessons.length > 0 && (
                          <div className="border-t bg-muted/30">
                            {module.lessons.map((lesson, lessonIndex) => (
                              <div
                                key={lesson.id}
                                className={`flex items-center gap-2 p-2 pl-12 cursor-pointer hover:bg-muted/50 transition-colors border-b last:border-b-0 ${
                                  editState.mode === 'lesson' && editState.lessonId === lesson.id
                                    ? 'bg-primary/10'
                                    : ''
                                }`}
                                onClick={() => selectLesson(lesson, module.id)}
                              >
                                <div className="flex flex-col gap-0.5">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-4 w-4 p-0"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleMoveLesson(module.id, lessonIndex, 'up');
                                    }}
                                    disabled={lessonIndex === 0}
                                  >
                                    <ArrowUp className="h-2.5 w-2.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-4 w-4 p-0"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleMoveLesson(module.id, lessonIndex, 'down');
                                    }}
                                    disabled={lessonIndex === module.lessons!.length - 1}
                                  >
                                    <ArrowDown className="h-2.5 w-2.5" />
                                  </Button>
                                </div>

                                <PlayCircle className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                <span className="text-sm truncate flex-1">{lesson.name}</span>
                                {!lesson.is_visible && (
                                  <EyeOff className="h-3 w-3 text-gray-400 flex-shrink-0" />
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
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
                        isLoading={uploadMaterialMutation.isPending || deleteMaterialMutation.isPending}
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
            onStatusFilterChange={setStatusFilter}
            onReview={(id, status, comment) =>
              reviewSubmissionMutation.mutate({ id, status, admin_comment: comment })
            }
            onDownload={(bucket, key) => downloadSubmissionMutation.mutate({ bucket, key })}
            onRefresh={() => refetchSubmissions()}
            isLoading={submissionsLoading || reviewSubmissionMutation.isPending}
            stats={stats}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
