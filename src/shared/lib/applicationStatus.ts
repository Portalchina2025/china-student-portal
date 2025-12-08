import type { LucideIcon } from "lucide-react";
import {
  CheckCircle,
  Clock,
  Download,
  FileText,
  University,
  XCircle
} from "lucide-react";

export type ApplicationStatus =
  | "pending"
  | "documents_requested"
  | "documents_accepted"
  | "preliminary_admission"
  | "invitation_received"
  | "rejected";

export type StatusBadgeVariant = "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "info";

export interface StatusInfo {
  variant: StatusBadgeVariant;
  label: string;
  icon: LucideIcon;
  progress: number; // Процент прогресса заявки (0-100)
  emoji: string; // Эмодзи для визуального отображения
}

export const APPLICATION_STATUS_MAP: Record<ApplicationStatus, StatusInfo> = {
  pending: {
    variant: "secondary",
    label: "На рассмотрении",
    icon: Clock,
    progress: 20,
    emoji: "📋"
  },
  documents_requested: {
    variant: "warning",
    label: "Запрос доп. документов",
    icon: FileText,
    progress: 40,
    emoji: "📄"
  },
  documents_accepted: {
    variant: "success",
    label: "Документы приняты",
    icon: CheckCircle,
    progress: 60,
    emoji: "✅"
  },
  preliminary_admission: {
    variant: "info",
    label: "Предварительное зачисление",
    icon: University,
    progress: 80,
    emoji: "🎓"
  },
  invitation_received: {
    variant: "success",
    label: "🎉 Приглашение получено",
    icon: Download,
    progress: 100,
    emoji: "🎉"
  },
  rejected: {
    variant: "destructive",
    label: "Заявка отклонена",
    icon: XCircle,
    progress: 100,
    emoji: "❌"
  }
};

export const getApplicationStatusInfo = (status: string): StatusInfo => {
  return APPLICATION_STATUS_MAP[status as ApplicationStatus] || APPLICATION_STATUS_MAP.pending;
};

/**
 * Получить процент прогресса по статусу заявки
 */
export const getProgressByStatus = (status: string): number => {
  const statusInfo = getApplicationStatusInfo(status);
  return statusInfo.progress;
};
