// Types
export type {
  AdmissionHomeworkItem,
  AdmissionLesson,
  AdmissionMaterial,
  AdmissionModule,
  CourseProgress,
  HomeworkStatus,
  HomeworkStatusInfo,
  HomeworkTimelineEvent,
  HomeworkTimelineEventInfo,
  HomeworkTimelineEventType,
  LessonWithDetails,
  ModuleWithProgress,
  StudentHomeworkSubmission,
  StudentLessonProgress,
} from './model/types';

export type { HomeworkReviewHistoryItem, SubmissionWithDetails } from './api/adminApi';

export {
  getHomeworkStatusInfo,
  getHomeworkTimelineEventInfo,
  getMaterialTypeLabel,
} from './model/types';

// Hooks
export {
  ADMISSION_QUERY_KEYS,
  getLessonHomeworkStatus,
  useDeleteHomework,
  useDownloadHomework,
  useDownloadMaterial,
  useHomeworkTimeline,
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
  useAdminSubmission,
  useAdminSubmissions,
  useHomeworkReviewHistory,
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
  useViewSubmissionFile,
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
