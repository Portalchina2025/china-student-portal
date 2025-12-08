// Transfer request status constants
export const TRANSFER_STATUSES = [
  'pending',
  'processing',
  'approved',
  'completed',
  'rejected',
  'cancelled'
] as const;

export type TransferStatus = (typeof TRANSFER_STATUSES)[number];

export const TRANSFER_STATUS_LABELS: Record<TransferStatus, string> = {
  pending: 'На рассмотрении',
  processing: 'В обработке',
  approved: 'Одобрено',
  completed: 'Выполнено',
  rejected: 'Отклонено',
  cancelled: 'Отменено'
};

export const TRANSFER_STATUS_EMOJI: Record<TransferStatus, string> = {
  pending: '⏳',
  processing: '🔄',
  approved: '✅',
  completed: '🎉',
  rejected: '❌',
  cancelled: '🚫'
};

export const TRANSFER_STATUS_PROGRESS: Record<TransferStatus, number> = {
  pending: 25,
  processing: 50,
  approved: 75,
  completed: 100,
  rejected: 0,
  cancelled: 0
};

export const TRANSFER_STATUS_VARIANT: Record<TransferStatus, 'secondary' | 'default' | 'destructive'> = {
  pending: 'secondary',
  processing: 'default',
  approved: 'default',
  completed: 'default',
  rejected: 'destructive',
  cancelled: 'secondary'
};

/**
 * Get transfer status info (label, emoji, variant)
 */
export function getTransferStatusInfo(status: TransferStatus) {
  return {
    label: TRANSFER_STATUS_LABELS[status] || status,
    emoji: TRANSFER_STATUS_EMOJI[status] || '',
    variant: TRANSFER_STATUS_VARIANT[status] || 'default',
    progress: TRANSFER_STATUS_PROGRESS[status] || 0
  };
}

