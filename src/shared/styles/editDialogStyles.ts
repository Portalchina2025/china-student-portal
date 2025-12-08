/**
 * ЭТАЛОННЫЕ СТИЛИ ДЛЯ ДИАЛОГОВ РЕДАКТИРОВАНИЯ
 *
 * Основан на диалоге "Профиль абитуриента" (src/pages/admin/Students.tsx)
 * Все диалоги редактирования должны использовать эти стили для единообразия UI
 */

export const EDIT_DIALOG_STYLES = {
  // ==================== DIALOG CONTAINER ====================

  /** Контейнер диалога: максимальная ширина и высота */
  dialogContent: "max-w-4xl max-h-[90vh]",

  /** Прокручиваемая область внутри диалога */
  scrollableArea: "space-y-6 overflow-y-auto max-h-[calc(90vh-200px)] pr-2",

  // ==================== CARDS ====================

  /** Стандартная карточка с полями */
  card: "shadow-sm",

  /** Карточка с акцентной левой границей (для прогресса, важной информации) */
  cardAccentBorder: "border-l-4 border-l-accent",

  /** Заголовок карточки */
  cardHeader: "pb-3",

  /** Контент карточки */
  cardContent: "pt-6",

  /** Заголовок с иконкой */
  cardTitleIcon: "flex items-center space-x-2",

  /** Иконка в заголовке */
  icon: "h-5 w-5 text-accent",

  // ==================== FORM FIELDS ====================

  /** Обертка для поля формы */
  fieldWrapper: "space-y-2",

  /** Label для поля */
  label: "text-sm font-medium",

  /** Input с серым фоном (ОСНОВНОЙ СТИЛЬ) */
  input: "bg-muted/50",

  /** Input с иконкой слева (добавить к input) */
  inputWithIcon: "pl-10 bg-muted/50",

  /** Textarea с серым фоном */
  textarea: "w-full min-h-[120px] px-3 py-2 text-sm rounded-md border border-input bg-muted/50 resize-none",

  /** Контейнер для иконки внутри input */
  iconContainer: "relative",

  /** Иконка внутри input */
  inputIcon: "absolute left-3 top-3 h-4 w-4 text-muted-foreground",

  // ==================== LAYOUT ====================

  /** Двухколоночная сетка (для desktop) */
  gridTwoColumns: "grid md:grid-cols-2 gap-6",

  /** Вертикальный стек полей с отступами */
  verticalStack: "space-y-4",

  /** Горизонтальная сетка из 2 полей */
  gridTwoFields: "grid grid-cols-2 gap-4",

  // ==================== TOGGLES (SWITCHES) ====================

  /** Контейнер переключателя */
  toggleContainer: "flex items-center justify-between p-3 rounded-lg border bg-card/50",

  /** Label переключателя */
  toggleLabel: "text-sm",

  /** Сам переключатель (checkbox стилизованный под switch) */
  toggleSwitch: "relative inline-flex items-center cursor-pointer",

  /** Скрытый checkbox */
  toggleInput: "sr-only peer",

  /** Визуальный switch */
  toggleVisual: "w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-accent/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent",

  // ==================== BUTTONS ====================

  /** Основная кнопка сохранения (растянутая) */
  primaryButton: "flex-1 bg-primary hover:bg-primary/90 text-white",

  /** Кнопка удаления (маленькая) */
  deleteButton: "variant-destructive size-sm",

  /** Контейнер для кнопок действий */
  actionButtons: "flex gap-2 pt-4 items-center",

  // ==================== PROGRESS BAR ====================

  /** Контейнер прогресс-бара */
  progressContainer: "p-4",

  /** Текст прогресса (сверху) */
  progressText: "flex items-center justify-between mb-2",

  /** Label прогресса */
  progressLabel: "text-sm font-medium",

  /** Значение прогресса */
  progressValue: "text-sm text-muted-foreground",

  /** Фоновая полоса прогресса */
  progressBg: "w-full bg-secondary rounded-full h-2",

  /** Заполненная часть прогресса */
  progressFill: "bg-accent h-2 rounded-full transition-all duration-300",

  // ==================== LISTS & ITEMS ====================

  /** Сетка для списка элементов (2 колонки) */
  itemsGrid: "grid grid-cols-2 gap-3",

  /** Элемент списка */
  listItem: "flex items-center justify-between p-3 rounded-lg border bg-card/50",

  /** Контент элемента списка */
  listItemContent: "flex items-center space-x-3 flex-1 min-w-0",

  /** Текст элемента с обрезкой */
  listItemText: "text-sm truncate",

  // ==================== BADGES & STATUS ====================

  /** Badge с количеством */
  countBadge: "text-xs px-1.5 py-0",

  /** Иконка статуса (галочка) */
  statusIconSuccess: "w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center",

  /** Иконка внутри статуса */
  statusCheckIcon: "h-4 w-4 text-green-600",

  /** Иконка номера по умолчанию */
  statusIconDefault: "w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-xs font-medium",

  // ==================== ACTION ICONS ====================

  /** Маленькая кнопка-иконка (просмотр, загрузка, удаление) */
  iconButton: "size-sm variant-ghost h-7 w-7 p-0",

  /** Маленькая кнопка удаления (красная) */
  iconButtonDelete: "size-sm variant-ghost h-7 w-7 p-0 text-destructive hover:text-destructive",

  /** Иконка в маленькой кнопке */
  smallIcon: "h-3 w-3",

  // ==================== DROPDOWN MENUS ====================

  /** Выпадающее меню */
  dropdown: "absolute left-0 top-full mt-1 z-50 min-w-64 max-w-md rounded-md border bg-popover p-2 text-popover-foreground shadow-md",

  /** Заголовок выпадающего меню */
  dropdownHeader: "text-xs font-medium text-muted-foreground px-2 py-1",

  /** Элемент выпадающего меню (обычный) */
  dropdownItem: "w-full flex items-center px-2 py-1.5 text-xs rounded hover:bg-accent hover:text-accent-foreground cursor-pointer",

  /** Элемент выпадающего меню (удаление) */
  dropdownItemDelete: "w-full flex items-center px-2 py-1.5 text-xs rounded hover:bg-destructive/20 text-destructive font-medium cursor-pointer",
} as const;

// ==================== ПРИМЕРЫ ИСПОЛЬЗОВАНИЯ ====================

/**
 * ПРИМЕР 1: Простое поле ввода
 *
 * <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
 *   <Label className={EDIT_DIALOG_STYLES.label}>Фамилия</Label>
 *   <Input
 *     value={data.lastName}
 *     onChange={handleChange}
 *     className={EDIT_DIALOG_STYLES.input}
 *   />
 * </div>
 */

/**
 * ПРИМЕР 2: Поле с иконкой
 *
 * <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
 *   <Label className={EDIT_DIALOG_STYLES.label}>Email</Label>
 *   <div className={EDIT_DIALOG_STYLES.iconContainer}>
 *     <MailIcon className={EDIT_DIALOG_STYLES.inputIcon} />
 *     <Input
 *       value={data.email}
 *       onChange={handleChange}
 *       className={EDIT_DIALOG_STYLES.inputWithIcon}
 *     />
 *   </div>
 * </div>
 */

/**
 * ПРИМЕР 3: Textarea
 *
 * <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
 *   <Label className={EDIT_DIALOG_STYLES.label}>Комментарий</Label>
 *   <textarea
 *     value={data.comment}
 *     onChange={handleChange}
 *     className={EDIT_DIALOG_STYLES.textarea}
 *   />
 * </div>
 */

/**
 * ПРИМЕР 4: Переключатель (Switch)
 *
 * <div className={EDIT_DIALOG_STYLES.toggleContainer}>
 *   <span className={EDIT_DIALOG_STYLES.toggleLabel}>Трансфер</span>
 *   <label className={EDIT_DIALOG_STYLES.toggleSwitch}>
 *     <input
 *       type="checkbox"
 *       checked={data.transferEnabled}
 *       onChange={handleToggle}
 *       className={EDIT_DIALOG_STYLES.toggleInput}
 *     />
 *     <div className={EDIT_DIALOG_STYLES.toggleVisual}></div>
 *   </label>
 * </div>
 */

/**
 * ПРИМЕР 5: Карточка с полями
 *
 * <Card className={EDIT_DIALOG_STYLES.card}>
 *   <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
 *     <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
 *       <User className={EDIT_DIALOG_STYLES.icon} />
 *       <span>Личные данные</span>
 *     </CardTitle>
 *   </CardHeader>
 *   <CardContent>
 *     <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
 *       <!-- Поля -->
 *     </div>
 *   </CardContent>
 * </Card>
 */

/**
 * ПРИМЕР 6: Прогресс-бар
 *
 * <Card className={EDIT_DIALOG_STYLES.cardAccentBorder}>
 *   <CardContent className={EDIT_DIALOG_STYLES.progressContainer}>
 *     <div className={EDIT_DIALOG_STYLES.progressText}>
 *       <span className={EDIT_DIALOG_STYLES.progressLabel}>Прогресс</span>
 *       <span className={EDIT_DIALOG_STYLES.progressValue}>{progress}%</span>
 *     </div>
 *     <div className={EDIT_DIALOG_STYLES.progressBg}>
 *       <div
 *         className={EDIT_DIALOG_STYLES.progressFill}
 *         style={{ width: `${progress}%` }}
 *       />
 *     </div>
 *   </CardContent>
 * </Card>
 */

/**
 * ПРИМЕР 7: Кнопки действий внизу диалога
 *
 * <div className={EDIT_DIALOG_STYLES.actionButtons}>
 *   <Button
 *     className={EDIT_DIALOG_STYLES.primaryButton}
 *     onClick={handleSave}
 *     disabled={!hasChanges}
 *   >
 *     Сохранить изменения
 *   </Button>
 *   <Button
 *     variant="destructive"
 *     size="sm"
 *     onClick={handleDelete}
 *   >
 *     <Trash2 className="h-3 w-3" />
 *   </Button>
 * </div>
 */

/**
 * ПРИМЕР 8: Полная структура диалога
 *
 * <Dialog open={isOpen} onOpenChange={setIsOpen}>
 *   <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
 *     <DialogHeader>
 *       <DialogTitle>Редактирование</DialogTitle>
 *     </DialogHeader>
 *
 *     <div className={EDIT_DIALOG_STYLES.scrollableArea}>
 *       <!-- Карточки с полями -->
 *     </div>
 *
 *     <div className={EDIT_DIALOG_STYLES.actionButtons}>
 *       <!-- Кнопки действий -->
 *     </div>
 *   </DialogContent>
 * </Dialog>
 */
