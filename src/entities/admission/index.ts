// Types
export type {
  AdmissionHomeworkItem,
  AdmissionLesson,
  AdmissionMaterial,
  AdmissionModule,
  CourseProgress,
  HomeworkStatus,
  HomeworkStatusInfo,
  LessonWithDetails,
  ModuleWithProgress,
  StudentHomeworkSubmission,
  StudentLessonProgress,
} from './model/types';

export {
  getHomeworkStatusInfo,
  getMaterialTypeLabel,
} from './model/types';

// Hooks
export {
  ADMISSION_QUERY_KEYS,
  getLessonHomeworkStatus,
  useDeleteHomework,
  useDownloadHomework,
  useDownloadMaterial,
  useLesson,
  useLessonSubmissions,
  useMarkLessonCompleted,
  useModules,
  useModulesWithProgress,
  useUploadHomework,
} from './hooks/useAdmission';

// Admin Hooks
export {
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
} from './hooks/useAdminAdmission';
