// Referral status constants
export const REFERRAL_STATUSES = ['pending', 'contacted', 'rejected'] as const;

export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

export const REFERRAL_STATUS_LABELS: Record<ReferralStatus, string> = {
  pending: 'Ожидает',
  contacted: 'Связались',
  rejected: 'Отклонено'
};

export const REFERRAL_STATUS_VARIANT: Record<ReferralStatus, 'secondary' | 'default' | 'destructive'> = {
  pending: 'secondary',
  contacted: 'default',
  rejected: 'destructive'
};

/**
 * Get referral status info (label, variant)
 */
export function getReferralStatusInfo(status: ReferralStatus | string) {
  const s = status as ReferralStatus;
  return {
    label: REFERRAL_STATUS_LABELS[s] || status,
    variant: REFERRAL_STATUS_VARIANT[s] || 'secondary'
  };
}

