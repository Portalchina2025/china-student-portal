/**
 * Notification templates for different entity types and statuses
 */

interface NotificationTemplate {
  title: string;
  message: string;
}

/**
 * Get notification template for application status change
 */
export function getApplicationNotification(
  status: string,
  universityName: string
): NotificationTemplate {
  const templates: Record<string, NotificationTemplate> = {
    pending: {
      title: "Заявка принята на рассмотрение",
      message: `Ваша заявка в ${universityName} принята на рассмотрение. Мы начали обработку ваших документов.`,
    },
    documents_requested: {
      title: "Запрошены дополнительные документы",
      message: `По вашей заявке в ${universityName} требуются дополнительные документы. В скором времени мы свяжемся с вами для уточнения деталей.`,
    },
    documents_accepted: {
      title: "Документы приняты",
      message: `Ваши документы для ${universityName} успешно приняты университетом и переданы на рассмотрение приемной комиссии.`,
    },
    preliminary_admission: {
      title: "Предварительное зачисление",
      message: `Поздравляем! Вы получили предварительное зачисление в ${universityName}. Ожидайте финального подтверждения.`,
    },
    invitation_received: {
      title: "Приглашение получено!",
      message: `Отличные новости! Вы получили официальное приглашение от ${universityName}. Приглашение доступно для скачивания в личном кабинете.`,
    },
    rejected: {
      title: "Заявка отклонена",
      message: `К сожалению, ваша заявка в ${universityName} была отклонена. Свяжитесь с вашим менеджером для уточнения деталей.`,
    },
  };

  return templates[status] || {
    title: "Статус заявки изменён",
    message: `Статус вашей заявки в ${universityName} был обновлён. Проверьте детали в личном кабинете.`,
  };
}

/**
 * Get notification template for visa status change
 */
export function getVisaNotification(currentStep: number): NotificationTemplate {
  const templates: Record<number, NotificationTemplate> = {
    1: {
      title: "Начат сбор документов для визы",
      message: "В скором времени мы свяжемся с вами для уточнения деталей.",
    },
    2: {
      title: "Документы на проверке",
      message: "Ваши документы проверяются нашими специалистами. Ожидайте обратной связи.",
    },
    3: {
      title: "Запрошены дополнительные документы",
      message: "Для оформления визы требуются дополнительные документы. В скором времени мы свяжемся с вами для уточнения деталей.",
    },
    4: {
      title: "Документы поданы",
      message: "Ваши документы успешно поданы в визовый центр. Ожидайте результатов рассмотрения.",
    },
    5: {
      title: "Документы в посольстве",
      message: "Ваши документы находятся на рассмотрении в посольстве. Следите за обновлениями статуса.",
    },
    6: {
      title: "Паспорт с визой получен!",
      message: "Отличные новости! Ваш паспорт с визой готов. Свяжитесь с менеджером для получения дополнительной информации.",
    },
  };

  return templates[currentStep] || {
    title: "Статус визы обновлён",
    message: "Статус вашей визовой заявки был обновлён. Проверьте детали в личном кабинете.",
  };
}

/**
 * Get notification template for dormitory status change
 */
export function getDormitoryNotification(status: string): NotificationTemplate {
  const templates: Record<string, NotificationTemplate> = {
    pending: {
      title: "Заявка на общежитие принята",
      message: "Ваша заявка на общежитие принята на рассмотрение. Мы свяжемся с вами в ближайшее время.",
    },
    processing: {
      title: "Заявка обрабатывается",
      message: "Ваша заявка на общежитие находится в обработке. Ожидайте обновлений.",
    },
    approved: {
      title: "Заявка одобрена!",
      message: "Поздравляем! Ваша заявка на общежитие одобрена. Свяжитесь с вашим менеджером для получения дополнительной информации.",
    },
    rejected: {
      title: "Заявка отклонена",
      message: "К сожалению, ваша заявка на общежитие была отклонена. Свяжитесь с вашим менеджером для уточнения деталей.",
    },
  };

  return templates[status] || {
    title: "Статус заявки на общежитие изменён",
    message: "Статус вашей заявки на общежитие был обновлён. Проверьте детали в личном кабинете.",
  };
}

/**
 * Get notification template for transfer status change
 */
export function getTransferNotification(status: string): NotificationTemplate {
  const templates: Record<string, NotificationTemplate> = {
    pending: {
      title: "Заявка на трансфер принята",
      message: "Ваша заявка на трансфер принята. Мы свяжемся с вами для уточнения деталей.",
    },
    confirmed: {
      title: "Трансфер подтверждён!",
      message: "Ваш трансфер подтверждён. Свяжитесь с вашим менеджером для получения дополнительной информации.",
    },
    in_progress: {
      title: "Трансфер в пути",
      message: "Водитель будет ожидать вас в назначенном месте. Свяжитесь с вашим менеджером для получения дополнительной информации.",
    },
    completed: {
      title: "Трансфер завершён",
      message: "Трансфер успешно завершён. Надеемся, поездка прошла комфортно!",
    },
    cancelled: {
      title: "Трансфер отменён",
      message: "Ваша заявка на трансфер была отменена. Свяжитесь с вашим менеджером для уточнения деталей.",
    },
  };

  return templates[status] || {
    title: "Статус трансфера изменён",
    message: "Статус вашего трансфера был обновлён. Проверьте детали в личном кабинете.",
  };
}

/**
 * Get notification for homework review (sent to student)
 */
export function getHomeworkReviewNotification(
  status: 'approved' | 'needs_revision',
  lessonName: string,
  moduleName?: string,
  adminComment?: string
): NotificationTemplate {
  const lessonContext = moduleName
    ? `в уроке "${lessonName}" (${moduleName})`
    : `в уроке "${lessonName}"`;

  if (status === 'approved') {
    return {
      title: 'Домашнее задание утверждено',
      message: `Ваше домашнее задание ${lessonContext} утверждено. Отличная работа!`,
    };
  }

  const commentSuffix = adminComment ? ` Комментарий куратора: ${adminComment}` : '';

  return {
    title: 'Домашнее задание на доработке',
    message: `Ваше домашнее задание ${lessonContext} отправлено на доработку.${commentSuffix}`,
  };
}

/**
 * Get notification for student document upload (sent to admin)
 */
export function getDocumentUploadNotification(
  studentName: string,
  documentName: string
): NotificationTemplate {
  return {
    title: 'Студент загрузил документ',
    message: `Студент ${studentName} загрузил документ: ${documentName}`,
  };
}

/**
 * Get notification for student activity (sent to admin)
 */
export function getStudentActivityNotification(
  studentName: string,
  action: string
): NotificationTemplate {
  return {
    title: 'Действие студента',
    message: `Студент ${studentName}: ${action}`,
  };
}

/**
 * Get link for entity type
 */
export function getEntityLink(
  entityType: "application" | "visa" | "dormitory" | "transfer" | "admission" | "document"
): string {
  const links: Record<string, string> = {
    application: "/",
    visa: "/visa",
    dormitory: "/dormitory",
    transfer: "/transfer",
    admission: "/admission",
    document: "/profile",
  };

  return links[entityType] || "/";
}
