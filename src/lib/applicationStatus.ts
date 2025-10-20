import {
  Clock,
  FileText,
  CheckCircle,
  University,
  Download,
  XCircle
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type ApplicationStatus =
  | "pending"
  | "documents_requested"
  | "documents_accepted"
  | "preliminary_admission"
  | "invitation_received"
  | "rejected";

export type StatusBadgeVariant = "default" | "secondary" | "destructive" | "outline";

export interface StatusInfo {
  variant: StatusBadgeVariant;
  label: string;
  icon: LucideIcon;
}

export const APPLICATION_STATUS_MAP: Record<ApplicationStatus, StatusInfo> = {
  pending: {
    variant: "secondary",
    label: "На рассмотрении",
    icon: Clock
  },
  documents_requested: {
    variant: "outline",
    label: "Запрос доп. документов",
    icon: FileText
  },
  documents_accepted: {
    variant: "default",
    label: "Документы приняты",
    icon: CheckCircle
  },
  preliminary_admission: {
    variant: "default",
    label: "Предварительное зачисление",
    icon: University
  },
  invitation_received: {
    variant: "default",
    label: "Приглашение получено",
    icon: Download
  },
  rejected: {
    variant: "destructive",
    label: "Заявка отклонена",
    icon: XCircle
  }
};

export const getApplicationStatusInfo = (status: string): StatusInfo => {
  return APPLICATION_STATUS_MAP[status as ApplicationStatus] || APPLICATION_STATUS_MAP.pending;
};
