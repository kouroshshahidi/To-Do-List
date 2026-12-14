export type Priority = 'P1' | 'P2' | 'P3' | 'P4';

export type CalendarSystem = 'jalali' | 'gregorian';

export type Language = 'en' | 'fa';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ViewMode = 'list' | 'kanban' | 'calendar' | 'matrix' | 'analytics';

export type GroupBy = 'none' | 'date' | 'priority' | 'project' | 'tag';

export type SmartListId =
  | 'inbox'
  | 'today'
  | 'tomorrow'
  | 'upcoming'
  | 'overdue'
  | 'nodate'
  | 'completed'
  | 'archived'
  | 'all';

export type RecurrenceFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export interface RecurrenceRule {
  calendar: CalendarSystem;
  frequency: RecurrenceFrequency;
  interval: number;
  /** 1-31 for monthly recurrence */
  dayOfMonth?: number;
  /** 0 = Sun, 1 = Mon, ..., 6 = Sat (JS Date.getDay convention) */
  daysOfWeek?: number[];
}

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskLink {
  id: string;
  label: string;
  url: string;
}

export interface Task {
  id: string;
  title: string;
  description: string; // Markdown supported
  notes: string;
  statusColumnId: string;
  completed: boolean;
  completedAt: string | null; // ISO YYYY-MM-DD
  archived: boolean;
  priority: Priority;
  /** Explicit Eisenhower urgency/importance overrides; derived from priority & due date if undefined */
  isUrgent?: boolean;
  isImportant?: boolean;
  projectId: string | null;
  tagIds: string[];
  dueDate: string | null; // Canonical local YYYY-MM-DD
  scheduledDate: string | null; // Canonical local YYYY-MM-DD
  reminderAt: string | null; // ISO local datetime YYYY-MM-DDTHH:mm
  reminderSnoozedUntil: string | null; // ISO timestamp
  reminderDismissed?: boolean;
  recurrence: RecurrenceRule | null;
  subtasks: Subtask[];
  links: TaskLink[];
  /** Task IDs that must be finished before this task */
  blockedBy: string[];
  estimatedMinutes: number;
  actualMinutes: number;
  createdAt: string; // ISO YYYY-MM-DD
  updatedAt: string; // ISO YYYY-MM-DD
}

export interface Project {
  id: string;
  name: string;
  nameFa?: string;
  color: string;
  parentId: string | null;
  collapsed?: boolean;
}

export interface Tag {
  id: string;
  name: string;
  nameFa?: string;
  color: string;
}

export interface KanbanColumn {
  id: string;
  title: string;
  titleFa?: string;
  color: string;
  isDoneColumn?: boolean;
}

export interface CalendarDateFilter {
  calendar: CalendarSystem;
  mode: 'none' | 'day' | 'week' | 'month' | 'range';
  anchorIso: string; // YYYY-MM-DD
  startIso: string | null;
  endIso: string | null;
}

export interface FilterState {
  search: string;
  smartList: SmartListId | null;
  projectId: string | null;
  tagIds: string[];
  priorities: Priority[];
  statusColumnIds: string[];
  jalaliFilter: CalendarDateFilter;
  gregorianFilter: CalendarDateFilter;
  showCompleted: boolean;
}

export interface SavedFilterPreset {
  id: string;
  name: string;
  nameFa?: string;
  filters: FilterState;
}

export interface PomodoroSession {
  id: string;
  taskId: string | null;
  projectId: string | null;
  dateIso: string; // YYYY-MM-DD
  minutes: number;
  completedAt: string;
}

export type AccentColor = 'emerald' | 'amber' | 'mono';

export interface AppSettings {
  language: Language;
  theme: ThemeMode;
  accent: AccentColor;
  sidebarCollapsed: boolean;
  defaultCalendar: CalendarSystem;
  persianDigits: boolean;
  pomodoroWorkMin: number;
  pomodoroShortBreakMin: number;
  pomodoroLongBreakMin: number;
}

export interface WorkspaceSnapshot {
  tasks: Task[];
  projects: Project[];
  tags: Tag[];
  columns: KanbanColumn[];
  savedFilters: SavedFilterPreset[];
  pomodoroSessions: PomodoroSession[];
}
