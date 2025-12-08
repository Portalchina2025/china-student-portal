// User role constants
export const USER_ROLES = ['student', 'admin'] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  student: 'Студент',
  admin: 'Администратор'
};

