export const STUDENT_HOMEWORK_FOCUS = 'homework';

type StudentHomeworkLinkParams = {
  lessonId: string;
  homeworkItemId: string;
};

type AdminHomeworkReviewLinkParams = {
  submissionId: string;
  status?: string;
};

type AdminStudentHomeworkLinkParams = StudentHomeworkLinkParams & {
  studentId: string;
};

export const buildStudentHomeworkLink = ({
  lessonId,
  homeworkItemId,
}: StudentHomeworkLinkParams): string => {
  const searchParams = new URLSearchParams({
    lessonId,
    homeworkItemId,
    focus: STUDENT_HOMEWORK_FOCUS,
  });

  return `/admission?${searchParams.toString()}`;
};

export const buildAdminHomeworkReviewLink = ({
  submissionId,
  status,
}: AdminHomeworkReviewLinkParams): string => {
  const searchParams = new URLSearchParams({
    tab: 'homework',
    submissionId,
  });

  if (status) {
    searchParams.set('status', status);
  }

  return `/admin/admission?${searchParams.toString()}`;
};

export const buildAdminStudentHomeworkLink = ({
  studentId,
  lessonId,
  homeworkItemId,
}: AdminStudentHomeworkLinkParams): string =>
  `/admin/students/${studentId}${buildStudentHomeworkLink({ lessonId, homeworkItemId })}`;

export const resolveNotificationLink = (link: string, studentId?: string): string => {
  if (!studentId || link.startsWith('/admin')) {
    return link;
  }

  return `/admin/students/${studentId}${link}`;
};
