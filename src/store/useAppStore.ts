import { create } from 'zustand';
import type {
  AccentColor,
  AppSettings,
  CalendarSystem,
  FilterState,
  GroupBy,
  KanbanColumn,
  Language,
  PomodoroSession,
  Priority,
  Project,
  SavedFilterPreset,
  SmartListId,
  Tag,
  Task,
  ThemeMode,
  ViewMode,
  WorkspaceSnapshot,
} from '../types';
import { buildEmptyWorkspace, DEFAULT_KANBAN_COLUMNS } from '../data/seedData';
import { getTranslations } from '../i18n/translations';
import { addDays, computeNextRecurrence, getTodayIso } from '../utils/calendar';
import { createDefaultFilterState } from '../utils/taskFilters';

const STORAGE_KEY = 'doran_workspace_v1';
const LEGACY_V2_KEY = 'mizan_workspace_v2';
const LEGACY_V1_KEY = 'mizan_workspace_v1';
const SETTINGS_KEY = 'doran_settings_v1';
const LEGACY_SETTINGS_KEY = 'mizan_settings_v1';
const MAX_HISTORY = 40;

type PomodoroPhase = 'work' | 'shortBreak' | 'longBreak';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'danger' | 'info';
  canUndo?: boolean;
}

interface PomodoroState {
  attachedTaskId: string | null;
  phase: PomodoroPhase;
  remainingSeconds: number;
  isRunning: boolean;
  focusModeOpen: boolean;
  widgetOpen: boolean;
}

interface AppStore extends WorkspaceSnapshot {
  // History for Undo / Redo
  past: WorkspaceSnapshot[];
  future: WorkspaceSnapshot[];
  // UI state
  viewMode: ViewMode;
  groupBy: GroupBy;
  filters: FilterState;
  selectedTaskId: string | null;
  commandPaletteOpen: boolean;
  dataModalOpen: boolean;
  mobileSidebarOpen: boolean;
  settings: AppSettings;
  pomodoro: PomodoroState;
  toasts: ToastItem[];

  // Toasts
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;

  // Navigation & UI
  setViewMode: (view: ViewMode) => void;
  setGroupBy: (groupBy: GroupBy) => void;
  setSelectedTaskId: (id: string | null) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setDataModalOpen: (open: boolean) => void;
  setMobileSidebarOpen: (open: boolean) => void;

  // Settings
  setLanguage: (lang: Language) => void;
  setTheme: (theme: ThemeMode) => void;
  setAccent: (accent: AccentColor) => void;
  toggleSidebarCollapsed: () => void;
  setDefaultCalendar: (cal: CalendarSystem) => void;
  togglePersianDigits: () => void;

  // Filters
  setFilters: (patch: Partial<FilterState>) => void;
  selectSmartList: (smartList: SmartListId) => void;
  selectProject: (projectId: string | null) => void;
  toggleTagFilter: (tagId: string) => void;
  togglePriorityFilter: (priority: Priority) => void;
  resetFilters: () => void;
  saveCurrentFilterPreset: (name: string) => void;
  applyFilterPreset: (presetId: string) => void;
  deleteFilterPreset: (presetId: string) => void;

  // Undo / Redo
  undo: () => void;
  redo: () => void;

  // Task CRUD
  addTask: (partial: Partial<Task> & { title: string }) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  toggleTaskComplete: (id: string) => void;
  duplicateTask: (id: string) => void;
  archiveTask: (id: string, archived?: boolean) => void;
  deleteTask: (id: string) => void;
  moveTaskToColumn: (taskId: string, columnId: string) => void;
  moveTaskToQuadrant: (taskId: string, isUrgent: boolean, isImportant: boolean) => void;
  snoozeReminder: (taskId: string, minutes: number) => void;
  dismissReminder: (taskId: string) => void;

  // Subtasks
  addSubtask: (taskId: string, title: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  deleteSubtask: (taskId: string, subtaskId: string) => void;

  // Projects (nested)
  addProject: (name: string, color: string, parentId: string | null) => void;
  toggleProjectCollapse: (projectId: string) => void;
  deleteProject: (projectId: string) => void;

  // Tags
  addTag: (name: string, color: string) => void;
  deleteTag: (tagId: string) => void;

  // Kanban Columns
  addColumn: (title: string, color: string) => void;
  renameColumn: (id: string, title: string) => void;
  deleteColumn: (id: string) => void;

  // Pomodoro & Focus Mode
  openFocusMode: (taskId: string | null) => void;
  closeFocusMode: () => void;
  setPomodoroWidgetOpen: (open: boolean) => void;
  attachPomodoroTask: (taskId: string | null) => void;
  setPomodoroPhase: (phase: PomodoroPhase) => void;
  togglePomodoroRunning: () => void;
  resetPomodoro: () => void;
  tickPomodoro: () => void;
  completePomodoroSession: () => void;

  // Data Portability
  importWorkspace: (snapshot: WorkspaceSnapshot) => void;
  importTasksMerge: (incomingTasks: Task[]) => void;
  clearAllData: () => void;
}

function takeSnapshot(state: WorkspaceSnapshot): WorkspaceSnapshot {
  return {
    tasks: state.tasks,
    projects: state.projects,
    tags: state.tags,
    columns: state.columns,
    savedFilters: state.savedFilters,
    pomodoroSessions: state.pomodoroSessions,
  };
}

function loadInitialWorkspace(): WorkspaceSnapshot {
  try {
    // Clean up legacy v1 demo-seeded key if present so stale demo data never lingers
    localStorage.removeItem(LEGACY_V1_KEY);
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const prevV2 = localStorage.getItem(LEGACY_V2_KEY);
      if (prevV2) {
        raw = prevV2;
        localStorage.setItem(STORAGE_KEY, prevV2);
        localStorage.removeItem(LEGACY_V2_KEY);
      }
    }
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.tasks)) {
        const columns =
          Array.isArray(parsed.columns) && parsed.columns.length > 0
            ? parsed.columns
            : DEFAULT_KANBAN_COLUMNS.map((c) => ({ ...c }));
        return {
          tasks: parsed.tasks,
          projects: Array.isArray(parsed.projects) ? parsed.projects : [],
          tags: Array.isArray(parsed.tags) ? parsed.tags : [],
          columns,
          savedFilters: Array.isArray(parsed.savedFilters) ? parsed.savedFilters : [],
          pomodoroSessions: Array.isArray(parsed.pomodoroSessions) ? parsed.pomodoroSessions : [],
        };
      }
    }
  } catch {
    // Fallback to clean empty workspace
  }
  const empty = buildEmptyWorkspace();
  persistWorkspace(empty);
  return empty;
}

function loadInitialSettings(): AppSettings {
  const defaults: AppSettings = {
    language: 'en',
    theme: 'dark',
    accent: 'emerald',
    sidebarCollapsed: false,
    defaultCalendar: 'jalali',
    persianDigits: false,
    pomodoroWorkMin: 25,
    pomodoroShortBreakMin: 5,
    pomodoroLongBreakMin: 15,
  };
  try {
    let raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      const prev = localStorage.getItem(LEGACY_SETTINGS_KEY);
      if (prev) {
        raw = prev;
        localStorage.setItem(SETTINGS_KEY, prev);
        localStorage.removeItem(LEGACY_SETTINGS_KEY);
      }
    }
    if (raw) {
      return { ...defaults, ...JSON.parse(raw), persianDigits: false };
    }
  } catch {
    // ignore
  }
  return defaults;
}

function persistWorkspace(snapshot: WorkspaceSnapshot) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // storage quota ignored gracefully
  }
}

function persistSettings(settings: AppSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

const initialWorkspace = loadInitialWorkspace();
const initialSettings = loadInitialSettings();

export const useAppStore = create<AppStore>((set, get) => {
  const commit = (updater: (s: AppStore) => Partial<WorkspaceSnapshot>) => {
    set((state) => {
      const prev = takeSnapshot(state);
      const patch = updater(state);
      const next: WorkspaceSnapshot = {
        ...prev,
        ...patch,
      };
      persistWorkspace(next);
      return {
        ...patch,
        past: [...state.past.slice(-(MAX_HISTORY - 1)), prev],
        future: [],
      };
    });
  };

  return {
    ...initialWorkspace,
    past: [],
    future: [],
    viewMode: 'list',
    groupBy: 'date',
    filters: createDefaultFilterState(),
    selectedTaskId: null,
    commandPaletteOpen: false,
    dataModalOpen: false,
    mobileSidebarOpen: false,
    settings: initialSettings,
    pomodoro: {
      attachedTaskId: initialWorkspace.tasks[0]?.id ?? null,
      phase: 'work',
      remainingSeconds: initialSettings.pomodoroWorkMin * 60,
      isRunning: false,
      focusModeOpen: false,
      widgetOpen: false,
    },
    toasts: [],

    pushToast: (toast) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      set((state) => ({
        toasts: [...state.toasts.slice(-2), { ...toast, id }],
      }));
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          set((state) => ({
            toasts: state.toasts.filter((item) => item.id !== id),
          }));
        }, 3600);
      }
    },

    dismissToast: (id) =>
      set((state) => ({
        toasts: state.toasts.filter((item) => item.id !== id),
      })),

    setViewMode: (viewMode) => set({ viewMode }),
    setGroupBy: (groupBy) => set({ groupBy }),
    setSelectedTaskId: (selectedTaskId) => set({ selectedTaskId }),
    setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
    setDataModalOpen: (dataModalOpen) => set({ dataModalOpen }),
    setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),

    setLanguage: (language) =>
      set((state) => {
        const settings = { ...state.settings, language };
        persistSettings(settings);
        return { settings };
      }),

    setTheme: (theme) =>
      set((state) => {
        const settings = { ...state.settings, theme };
        persistSettings(settings);
        return { settings };
      }),

    setAccent: (accent) =>
      set((state) => {
        const settings = { ...state.settings, accent };
        persistSettings(settings);
        return { settings };
      }),

    toggleSidebarCollapsed: () =>
      set((state) => {
        const settings = { ...state.settings, sidebarCollapsed: !state.settings.sidebarCollapsed };
        persistSettings(settings);
        return { settings };
      }),

    setDefaultCalendar: (defaultCalendar) =>
      set((state) => {
        const settings = { ...state.settings, defaultCalendar };
        persistSettings(settings);
        return { settings };
      }),

    togglePersianDigits: () =>
      set((state) => {
        const settings = { ...state.settings, persianDigits: false };
        persistSettings(settings);
        return { settings };
      }),

    setFilters: (patch) =>
      set((state) => ({
        filters: { ...state.filters, ...patch },
      })),

    selectSmartList: (smartList) =>
      set((state) => ({
        filters: {
          ...state.filters,
          smartList,
          projectId: null,
        },
        mobileSidebarOpen: false,
      })),

    selectProject: (projectId) =>
      set((state) => ({
        filters: {
          ...state.filters,
          projectId,
          smartList: 'all',
        },
        mobileSidebarOpen: false,
      })),

    toggleTagFilter: (tagId) =>
      set((state) => {
        const exists = state.filters.tagIds.includes(tagId);
        return {
          filters: {
            ...state.filters,
            tagIds: exists
              ? state.filters.tagIds.filter((t) => t !== tagId)
              : [...state.filters.tagIds, tagId],
          },
        };
      }),

    togglePriorityFilter: (priority) =>
      set((state) => {
        const exists = state.filters.priorities.includes(priority);
        return {
          filters: {
            ...state.filters,
            priorities: exists
              ? state.filters.priorities.filter((p) => p !== priority)
              : [...state.filters.priorities, priority],
          },
        };
      }),

    resetFilters: () => set({ filters: createDefaultFilterState() }),

    saveCurrentFilterPreset: (name) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const preset: SavedFilterPreset = {
        id: `preset-${Date.now()}`,
        name: trimmed,
        filters: structuredClone(get().filters),
      };
      commit((s) => ({ savedFilters: [...s.savedFilters, preset] }));
      const t = getTranslations(get().settings.language);
      get().pushToast({ message: t.toastPresetSaved, tone: 'success' });
    },

    applyFilterPreset: (presetId) => {
      const preset = get().savedFilters.find((p) => p.id === presetId);
      if (!preset) return;
      set({ filters: structuredClone(preset.filters), mobileSidebarOpen: false });
    },

    deleteFilterPreset: (presetId) => {
      commit((s) => ({
        savedFilters: s.savedFilters.filter((p) => p.id !== presetId),
      }));
    },

    undo: () =>
      set((state) => {
        if (state.past.length === 0) return state;
        const previous = state.past[state.past.length - 1];
        const current = takeSnapshot(state);
        persistWorkspace(previous);
        return {
          ...previous,
          past: state.past.slice(0, -1),
          future: [current, ...state.future.slice(0, MAX_HISTORY - 1)],
        };
      }),

    redo: () =>
      set((state) => {
        if (state.future.length === 0) return state;
        const next = state.future[0];
        const current = takeSnapshot(state);
        persistWorkspace(next);
        return {
          ...next,
          past: [...state.past, current],
          future: state.future.slice(1),
        };
      }),

    addTask: (partial) => {
      const today = getTodayIso();
      const defaultCol = get().columns.find((c) => !c.isDoneColumn)?.id ?? 'col-todo';
      const newTask: Task = {
        id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: partial.title.trim() || 'Untitled task',
        description: partial.description ?? '',
        notes: partial.notes ?? '',
        statusColumnId: partial.statusColumnId ?? defaultCol,
        completed: partial.completed ?? false,
        completedAt: partial.completed ? today : null,
        archived: false,
        priority: partial.priority ?? 'P3',
        isUrgent: partial.isUrgent,
        isImportant: partial.isImportant,
        projectId: partial.projectId ?? null,
        tagIds: partial.tagIds ?? [],
        dueDate: partial.dueDate !== undefined ? partial.dueDate : null,
        scheduledDate: partial.scheduledDate !== undefined ? partial.scheduledDate : null,
        reminderAt: partial.reminderAt ?? null,
        reminderSnoozedUntil: null,
        recurrence: partial.recurrence ?? null,
        subtasks: partial.subtasks ?? [],
        links: partial.links ?? [],
        blockedBy: partial.blockedBy ?? [],
        estimatedMinutes: partial.estimatedMinutes ?? 30,
        actualMinutes: partial.actualMinutes ?? 0,
        createdAt: today,
        updatedAt: today,
      };
      commit((s) => ({ tasks: [newTask, ...s.tasks] }));
      return newTask;
    },

    updateTask: (id, patch) => {
      const today = getTodayIso();
      commit((s) => ({
        tasks: s.tasks.map((t) =>
          t.id === id ? { ...t, ...patch, updatedAt: today } : t
        ),
      }));
    },

    toggleTaskComplete: (id) => {
      const today = getTodayIso();
      const doneCol = get().columns.find((c) => c.isDoneColumn)?.id;
      const todoCol = get().columns.find((c) => !c.isDoneColumn)?.id ?? 'col-todo';

      commit((s) => {
        const target = s.tasks.find((t) => t.id === id);
        if (!target) return {};
        const nextCompleted = !target.completed;
        const updatedTasks = s.tasks.map((t) =>
          t.id === id
            ? {
                ...t,
                completed: nextCompleted,
                completedAt: nextCompleted ? today : null,
                statusColumnId: nextCompleted
                  ? (doneCol ?? t.statusColumnId)
                  : t.statusColumnId === doneCol
                    ? todoCol
                    : t.statusColumnId,
                updatedAt: today,
              }
            : t
        );

        // If completing a recurring task, automatically schedule the next occurrence using its Jalali or Gregorian rule!
        if (nextCompleted && target.recurrence) {
          const anchor = target.dueDate ?? target.scheduledDate ?? today;
          const nextDue = computeNextRecurrence(anchor, target.recurrence);
          const nextReminder = target.reminderAt
            ? `${nextDue}T${target.reminderAt.split('T')[1] ?? '09:00'}`
            : null;
          const nextOccurrence: Task = {
            ...structuredClone(target),
            id: `task-${Date.now()}-rec`,
            completed: false,
            completedAt: null,
            statusColumnId: todoCol,
            dueDate: nextDue,
            scheduledDate: target.scheduledDate ? nextDue : null,
            reminderAt: nextReminder,
            reminderSnoozedUntil: null,
            reminderDismissed: false,
            subtasks: target.subtasks.map((st, idx) => ({
              ...st,
              id: `st-${Date.now()}-${idx}`,
              completed: false,
            })),
            actualMinutes: 0,
            createdAt: today,
            updatedAt: today,
          };
          return { tasks: [nextOccurrence, ...updatedTasks] };
        }

        return { tasks: updatedTasks };
      });
      const after = get().tasks.find((tk) => tk.id === id);
      if (after) {
        const t = getTranslations(get().settings.language);
        get().pushToast({
          message: after.completed ? t.toastTaskCompleted : t.toastTaskReopened,
          tone: after.completed ? 'success' : 'info',
          canUndo: true,
        });
      }
    },

    duplicateTask: (id) => {
      const target = get().tasks.find((t) => t.id === id);
      if (!target) return;
      const today = getTodayIso();
      const copy: Task = {
        ...structuredClone(target),
        id: `task-${Date.now()}-dup`,
        title: `${target.title} (Copy)`,
        completed: false,
        completedAt: null,
        archived: false,
        createdAt: today,
        updatedAt: today,
      };
      commit((s) => ({ tasks: [copy, ...s.tasks] }));
    },

    archiveTask: (id, archived = true) => {
      const today = getTodayIso();
      commit((s) => ({
        tasks: s.tasks.map((t) => (t.id === id ? { ...t, archived, updatedAt: today } : t)),
      }));
      if (archived && get().selectedTaskId === id) {
        set({ selectedTaskId: null });
      }
      const t = getTranslations(get().settings.language);
      get().pushToast({
        message: archived ? t.toastTaskArchived : t.toastTaskRestored,
        tone: 'info',
        canUndo: true,
      });
    },

    deleteTask: (id) => {
      const existed = get().tasks.some((tk) => tk.id === id);
      commit((s) => ({
        tasks: s.tasks
          .filter((t) => t.id !== id)
          .map((t) =>
            t.blockedBy.includes(id)
              ? { ...t, blockedBy: t.blockedBy.filter((b) => b !== id) }
              : t
          ),
      }));
      if (get().selectedTaskId === id) {
        set({ selectedTaskId: null });
      }
      if (existed) {
        const t = getTranslations(get().settings.language);
        get().pushToast({
          message: t.toastTaskDeleted,
          tone: 'danger',
          canUndo: true,
        });
      }
    },

    moveTaskToColumn: (taskId, columnId) => {
      const col = get().columns.find((c) => c.id === columnId);
      const today = getTodayIso();
      commit((s) => ({
        tasks: s.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const isDone = Boolean(col?.isDoneColumn);
          return {
            ...t,
            statusColumnId: columnId,
            completed: isDone,
            completedAt: isDone ? (t.completedAt ?? today) : null,
            updatedAt: today,
          };
        }),
      }));
    },

    moveTaskToQuadrant: (taskId, isUrgent, isImportant) => {
      const today = getTodayIso();
      const priority: Priority =
        isUrgent && isImportant
          ? 'P1'
          : !isUrgent && isImportant
            ? 'P2'
            : isUrgent && !isImportant
              ? 'P3'
              : 'P4';
      commit((s) => ({
        tasks: s.tasks.map((t) =>
          t.id === taskId ? { ...t, isUrgent, isImportant, priority, updatedAt: today } : t
        ),
      }));
    },

    snoozeReminder: (taskId, minutes) => {
      const targetTime = new Date(Date.now() + minutes * 60000);
      const isoLocal = `${targetTime.getFullYear()}-${String(targetTime.getMonth() + 1).padStart(2, '0')}-${String(targetTime.getDate()).padStart(2, '0')}T${String(targetTime.getHours()).padStart(2, '0')}:${String(targetTime.getMinutes()).padStart(2, '0')}`;
      commit((s) => ({
        tasks: s.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                reminderAt: isoLocal,
                reminderSnoozedUntil: targetTime.toISOString(),
                reminderDismissed: false,
              }
            : t
        ),
      }));
    },

    dismissReminder: (taskId) => {
      commit((s) => ({
        tasks: s.tasks.map((t) =>
          t.id === taskId ? { ...t, reminderDismissed: true } : t
        ),
      }));
    },

    addSubtask: (taskId, title) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      commit((s) => ({
        tasks: s.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                subtasks: [
                  ...t.subtasks,
                  { id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, title: trimmed, completed: false },
                ],
              }
            : t
        ),
      }));
    },

    toggleSubtask: (taskId, subtaskId) => {
      commit((s) => ({
        tasks: s.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                subtasks: t.subtasks.map((st) =>
                  st.id === subtaskId ? { ...st, completed: !st.completed } : st
                ),
              }
            : t
        ),
      }));
    },

    deleteSubtask: (taskId, subtaskId) => {
      commit((s) => ({
        tasks: s.tasks.map((t) =>
          t.id === taskId
            ? { ...t, subtasks: t.subtasks.filter((st) => st.id !== subtaskId) }
            : t
        ),
      }));
    },

    addProject: (name, color, parentId) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const proj: Project = {
        id: `proj-${Date.now()}`,
        name: trimmed,
        color,
        parentId,
      };
      commit((s) => ({ projects: [...s.projects, proj] }));
    },

    toggleProjectCollapse: (projectId) => {
      set((state) => {
        const projects = state.projects.map((p) =>
          p.id === projectId ? { ...p, collapsed: !p.collapsed } : p
        );
        persistWorkspace({ ...takeSnapshot(state), projects });
        return { projects };
      });
    },

    deleteProject: (projectId) => {
      commit((s) => ({
        projects: s.projects
          .filter((p) => p.id !== projectId)
          .map((p) => (p.parentId === projectId ? { ...p, parentId: null } : p)),
        tasks: s.tasks.map((t) => (t.projectId === projectId ? { ...t, projectId: null } : t)),
      }));
      if (get().filters.projectId === projectId) {
        set((s) => ({ filters: { ...s.filters, projectId: null } }));
      }
    },

    addTag: (name, color) => {
      const trimmed = name.trim();
      if (!trimmed) return;
      const tag: Tag = { id: `tag-${Date.now()}`, name: trimmed, color };
      commit((s) => ({ tags: [...s.tags, tag] }));
    },

    deleteTag: (tagId) => {
      commit((s) => ({
        tags: s.tags.filter((t) => t.id !== tagId),
        tasks: s.tasks.map((t) => ({
          ...t,
          tagIds: t.tagIds.filter((id) => id !== tagId),
        })),
      }));
    },

    addColumn: (title, color) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const col: KanbanColumn = {
        id: `col-${Date.now()}`,
        title: trimmed,
        color,
      };
      commit((s) => ({ columns: [...s.columns, col] }));
    },

    renameColumn: (id, title) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      commit((s) => ({
        columns: s.columns.map((c) => (c.id === id ? { ...c, title: trimmed, titleFa: trimmed } : c)),
      }));
    },

    deleteColumn: (id) => {
      const cols = get().columns;
      if (cols.length <= 1) return;
      const fallbackId = cols.find((c) => c.id !== id)!.id;
      commit((s) => ({
        columns: s.columns.filter((c) => c.id !== id),
        tasks: s.tasks.map((t) =>
          t.statusColumnId === id ? { ...t, statusColumnId: fallbackId } : t
        ),
      }));
    },

    openFocusMode: (taskId) =>
      set((state) => ({
        pomodoro: {
          ...state.pomodoro,
          attachedTaskId: taskId ?? state.pomodoro.attachedTaskId,
          focusModeOpen: true,
        },
      })),

    closeFocusMode: () =>
      set((state) => ({
        pomodoro: { ...state.pomodoro, focusModeOpen: false },
      })),

    setPomodoroWidgetOpen: (widgetOpen) =>
      set((state) => ({
        pomodoro: { ...state.pomodoro, widgetOpen },
      })),

    attachPomodoroTask: (attachedTaskId) =>
      set((state) => ({
        pomodoro: { ...state.pomodoro, attachedTaskId },
      })),

    setPomodoroPhase: (phase) =>
      set((state) => {
        const mins =
          phase === 'work'
            ? state.settings.pomodoroWorkMin
            : phase === 'shortBreak'
              ? state.settings.pomodoroShortBreakMin
              : state.settings.pomodoroLongBreakMin;
        return {
          pomodoro: {
            ...state.pomodoro,
            phase,
            remainingSeconds: mins * 60,
            isRunning: false,
          },
        };
      }),

    togglePomodoroRunning: () =>
      set((state) => ({
        pomodoro: { ...state.pomodoro, isRunning: !state.pomodoro.isRunning },
      })),

    resetPomodoro: () =>
      set((state) => {
        const mins =
          state.pomodoro.phase === 'work'
            ? state.settings.pomodoroWorkMin
            : state.pomodoro.phase === 'shortBreak'
              ? state.settings.pomodoroShortBreakMin
              : state.settings.pomodoroLongBreakMin;
        return {
          pomodoro: {
            ...state.pomodoro,
            remainingSeconds: mins * 60,
            isRunning: false,
          },
        };
      }),

    tickPomodoro: () => {
      const { pomodoro } = get();
      if (!pomodoro.isRunning) return;
      if (pomodoro.remainingSeconds <= 1) {
        get().completePomodoroSession();
      } else {
        set((state) => ({
          pomodoro: {
            ...state.pomodoro,
            remainingSeconds: state.pomodoro.remainingSeconds - 1,
          },
        }));
      }
    },

    completePomodoroSession: () => {
      const state = get();
      const { pomodoro, settings, tasks } = state;
      const isWork = pomodoro.phase === 'work';
      const elapsedSeconds = settings.pomodoroWorkMin * 60 - pomodoro.remainingSeconds;
      const loggedMinutes = isWork
        ? Math.max(1, Math.round((elapsedSeconds > 60 ? elapsedSeconds : settings.pomodoroWorkMin * 60) / 60))
        : 0;

      if (isWork && loggedMinutes > 0) {
        const today = getTodayIso();
        const attached = tasks.find((t) => t.id === pomodoro.attachedTaskId) ?? null;
        const session: PomodoroSession = {
          id: `pom-${Date.now()}`,
          taskId: attached?.id ?? null,
          projectId: attached?.projectId ?? null,
          dateIso: today,
          minutes: loggedMinutes,
          completedAt: new Date().toISOString(),
        };
        commit((s) => ({
          pomodoroSessions: [session, ...s.pomodoroSessions],
          tasks: attached
            ? s.tasks.map((t) =>
                t.id === attached.id
                  ? { ...t, actualMinutes: t.actualMinutes + loggedMinutes, updatedAt: today }
                  : t
              )
            : s.tasks,
        }));
      }

      const nextPhase: PomodoroPhase = isWork ? 'shortBreak' : 'work';
      const nextMin =
        nextPhase === 'work' ? settings.pomodoroWorkMin : settings.pomodoroShortBreakMin;
      set((s) => ({
        pomodoro: {
          ...s.pomodoro,
          phase: nextPhase,
          remainingSeconds: nextMin * 60,
          isRunning: false,
        },
      }));
    },

    importWorkspace: (snapshot) => {
      commit(() => ({
        tasks: snapshot.tasks,
        projects: snapshot.projects,
        tags: snapshot.tags,
        columns:
          snapshot.columns.length > 0
            ? snapshot.columns
            : DEFAULT_KANBAN_COLUMNS.map((c) => ({ ...c })),
        savedFilters: snapshot.savedFilters,
        pomodoroSessions: snapshot.pomodoroSessions,
      }));
    },

    importTasksMerge: (incomingTasks) => {
      commit((s) => {
        const existingIds = new Set(s.tasks.map((t) => t.id));
        const deduped = incomingTasks.map((t, i) =>
          existingIds.has(t.id) ? { ...t, id: `${t.id}-imp-${Date.now()}-${i}` } : t
        );
        return { tasks: [...deduped, ...s.tasks] };
      });
    },

    clearAllData: () => {
      const empty = buildEmptyWorkspace();
      persistWorkspace(empty);
      try {
        localStorage.removeItem(LEGACY_V1_KEY);
        localStorage.removeItem(LEGACY_V2_KEY);
      } catch {
        // ignore
      }
      set((state) => ({
        ...empty,
        past: [],
        future: [],
        filters: createDefaultFilterState(),
        selectedTaskId: null,
        pomodoro: {
          attachedTaskId: null,
          phase: 'work',
          remainingSeconds: state.settings.pomodoroWorkMin * 60,
          isRunning: false,
          focusModeOpen: false,
          widgetOpen: false,
        },
      }));
    },
  };
});

// Helper re-export for quick date presets
export { addDays, getTodayIso };
