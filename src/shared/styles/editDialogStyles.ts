/**
 * STANDARD STYLES FOR EDIT DIALOGS
 *
 * Based on "Student Profile" dialog (src/pages/admin/Students.tsx)
 * All edit dialogs should use these styles for UI consistency
 */

export const EDIT_DIALOG_STYLES = {

  /** Dialog container: max width and height */
  dialogContent: "max-w-4xl max-h-[90vh]",

  /** Scrollable area inside dialog */
  scrollableArea: "space-y-6 overflow-y-auto max-h-[calc(90vh-200px)] pr-2",

  /** Standard card with fields */
  card: "shadow-sm",

  /** Card with accent left border (for progress, important info) */
  cardAccentBorder: "border-l-4 border-l-accent",

  /** Card header */
  cardHeader: "pb-3",

  /** Card content */
  cardContent: "pt-6",

  /** Title with icon */
  cardTitleIcon: "flex items-center space-x-2",

  /** Icon in header */
  icon: "h-5 w-5 text-accent",

  /** Form field wrapper */
  fieldWrapper: "space-y-2",

  /** Field label */
  label: "text-sm font-medium",

  /** Input with gray background (MAIN STYLE) */
  input: "bg-muted/50",

  /** Input with left icon (add to input) */
  inputWithIcon: "pl-10 bg-muted/50",

  /** Textarea with gray background */
  textarea: "w-full min-h-[120px] px-3 py-2 text-sm rounded-md border border-input bg-muted/50 resize-y [field-sizing:content]",

  /** Icon container inside input */
  iconContainer: "relative",

  /** Icon inside input */
  inputIcon: "absolute left-3 top-3 h-4 w-4 text-muted-foreground",

  /** Two-column grid (for desktop) */
  gridTwoColumns: "grid md:grid-cols-2 gap-6",

  /** Vertical stack of fields with spacing */
  verticalStack: "space-y-4",

  /** Horizontal grid of 2 fields */
  gridTwoFields: "grid grid-cols-2 gap-4",

  /** Toggle container */
  toggleContainer: "flex items-center justify-between p-3 rounded-lg border bg-card/50",

  /** Toggle label */
  toggleLabel: "text-sm",

  /** Toggle switch (checkbox styled as switch) */
  toggleSwitch: "relative inline-flex items-center cursor-pointer",

  /** Hidden checkbox */
  toggleInput: "sr-only peer",

  /** Visual switch */
  toggleVisual: "w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-accent/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent",

  /** Primary save button (stretched) */
  primaryButton: "flex-1 bg-primary hover:bg-primary/90 text-white",

  /** Delete button (small) */
  deleteButton: "variant-destructive size-sm",

  /** Action buttons container */
  actionButtons: "flex gap-2 pt-4 items-center",

  /** Progress bar container */
  progressContainer: "p-4",

  /** Progress text (top) */
  progressText: "flex items-center justify-between mb-2",

  /** Progress label */
  progressLabel: "text-sm font-medium",

  /** Progress value */
  progressValue: "text-sm text-muted-foreground",

  /** Progress background bar */
  progressBg: "w-full bg-secondary rounded-full h-2",

  /** Progress filled part */
  progressFill: "bg-accent h-2 rounded-full transition-all duration-300",

  /** Grid for list items (2 columns) */
  itemsGrid: "grid grid-cols-2 gap-3",

  /** List item */
  listItem: "flex items-center justify-between p-3 rounded-lg border bg-card/50",

  /** List item content */
  listItemContent: "flex items-center space-x-3 flex-1 min-w-0",

  /** List item text with truncation */
  listItemText: "text-sm truncate",

  /** Count badge */
  countBadge: "text-xs px-1.5 py-0",

  /** Status icon (checkmark) */
  statusIconSuccess: "w-6 h-6 rounded-full bg-green-500/20 flex items-center justify-center",

  /** Icon inside status */
  statusCheckIcon: "h-4 w-4 text-green-600",

  /** Default number icon */
  statusIconDefault: "w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-xs font-medium",

  /** Small icon button (view, upload, delete) */
  iconButton: "size-sm variant-ghost h-7 w-7 p-0",

  /** Small delete button (red) */
  iconButtonDelete: "size-sm variant-ghost h-7 w-7 p-0 text-destructive hover:text-destructive",

  /** Icon in small button */
  smallIcon: "h-3 w-3",

  /** Dropdown menu */
  dropdown: "absolute left-0 top-full mt-1 z-50 min-w-64 max-w-md rounded-md border bg-popover p-2 text-popover-foreground shadow-md",

  /** Dropdown menu header */
  dropdownHeader: "text-xs font-medium text-muted-foreground px-2 py-1",

  /** Dropdown menu item (normal) */
  dropdownItem: "w-full flex items-center px-2 py-1.5 text-xs rounded hover:bg-accent hover:text-accent-foreground cursor-pointer",

  /** Dropdown menu item (delete) */
  dropdownItemDelete: "w-full flex items-center px-2 py-1.5 text-xs rounded hover:bg-destructive/20 text-destructive font-medium cursor-pointer",
} as const;

/**
 * EXAMPLE 1: Simple input field
 *
 * <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
 *   <Label className={EDIT_DIALOG_STYLES.label}>Last Name</Label>
 *   <Input
 *     value={data.lastName}
 *     onChange={handleChange}
 *     className={EDIT_DIALOG_STYLES.input}
 *   />
 * </div>
 */

/**
 * EXAMPLE 2: Field with icon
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
 * EXAMPLE 3: Textarea
 *
 * <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
 *   <Label className={EDIT_DIALOG_STYLES.label}>Comment</Label>
 *   <textarea
 *     value={data.comment}
 *     onChange={handleChange}
 *     className={EDIT_DIALOG_STYLES.textarea}
 *   />
 * </div>
 */

/**
 * EXAMPLE 4: Toggle (Switch)
 *
 * <div className={EDIT_DIALOG_STYLES.toggleContainer}>
 *   <span className={EDIT_DIALOG_STYLES.toggleLabel}>Transfer</span>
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
 * EXAMPLE 5: Card with fields
 *
 * <Card className={EDIT_DIALOG_STYLES.card}>
 *   <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
 *     <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
 *       <User className={EDIT_DIALOG_STYLES.icon} />
 *       <span>Personal Data</span>
 *     </CardTitle>
 *   </CardHeader>
 *   <CardContent>
 *     <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
 *       <!-- Fields -->
 *     </div>
 *   </CardContent>
 * </Card>
 */

/**
 * EXAMPLE 6: Progress bar
 *
 * <Card className={EDIT_DIALOG_STYLES.cardAccentBorder}>
 *   <CardContent className={EDIT_DIALOG_STYLES.progressContainer}>
 *     <div className={EDIT_DIALOG_STYLES.progressText}>
 *       <span className={EDIT_DIALOG_STYLES.progressLabel}>Progress</span>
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
 * EXAMPLE 7: Action buttons at bottom of dialog
 *
 * <div className={EDIT_DIALOG_STYLES.actionButtons}>
 *   <Button
 *     className={EDIT_DIALOG_STYLES.primaryButton}
 *     onClick={handleSave}
 *     disabled={!hasChanges}
 *   >
 *     Save Changes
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
 * EXAMPLE 8: Full dialog structure
 *
 * <Dialog open={isOpen} onOpenChange={setIsOpen}>
 *   <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
 *     <DialogHeader>
 *       <DialogTitle>Edit</DialogTitle>
 *     </DialogHeader>
 *
 *     <div className={EDIT_DIALOG_STYLES.scrollableArea}>
 *       <!-- Cards with fields -->
 *     </div>
 *
 *     <div className={EDIT_DIALOG_STYLES.actionButtons}>
 *       <!-- Action buttons -->
 *     </div>
 *   </DialogContent>
 * </Dialog>
 */
