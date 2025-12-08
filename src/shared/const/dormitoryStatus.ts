// Dormitory request status constants
export const DORMITORY_STATUSES = [
  'pending',
  'processing',
  'approved',
  'completed',
  'rejected',
  'cancelled'
] as const;

export type DormitoryStatus = (typeof DORMITORY_STATUSES)[number];

export const DORMITORY_STATUS_LABELS: Record<DormitoryStatus, string> = {
  pending: 'На рассмотрении',
  processing: 'В обработке',
  approved: 'Одобрено',
  completed: 'Заселен',
  rejected: 'Отклонено',
  cancelled: 'Отменено'
};

export const DORMITORY_STATUS_EMOJI: Record<DormitoryStatus, string> = {
  pending: '⏳',
  processing: '🔄',
  approved: '✅',
  completed: '🏠',
  rejected: '❌',
  cancelled: '🚫'
};

export const DORMITORY_STATUS_PROGRESS: Record<DormitoryStatus, number> = {
  pending: 25,
  processing: 50,
  approved: 75,
  completed: 100,
  rejected: 0,
  cancelled: 0
};

export const DORMITORY_STATUS_VARIANT: Record<DormitoryStatus, 'secondary' | 'default' | 'destructive'> = {
  pending: 'secondary',
  processing: 'default',
  approved: 'default',
  completed: 'default',
  rejected: 'destructive',
  cancelled: 'secondary'
};

/**
 * Get dormitory status info (label, emoji, variant)
 */
export function getDormitoryStatusInfo(status: DormitoryStatus) {
  return {
    label: DORMITORY_STATUS_LABELS[status] || status,
    emoji: DORMITORY_STATUS_EMOJI[status] || '',
    variant: DORMITORY_STATUS_VARIANT[status] || 'default',
    progress: DORMITORY_STATUS_PROGRESS[status] || 0
  };
}

