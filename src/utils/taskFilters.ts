import type {
  CalendarDateFilter,
  FilterState,
  GroupBy,
  Language,
  PomodoroSession,
  Priority,
  Project,
  SmartListId,
  Tag,
  Task,
} from '../types';
import { addDays, formatDualDate, getCalendarRange, getTodayIso } from './calendar';

export const PRIORITY_ORDER: Record<Priority, number> = {
  P1: 1,
  P2: 2,
  P3: 3,
  P4: 4,
};

export function createDefaultFilterState(todayIso = getTodayIso()): FilterState {
  return {
    search: '',
    smartList: 'all',
    projectId: null,
    tagIds: [],
    priorities: [],
    statusColumnIds: [],
    jalaliFilter: {
      calendar: 'jalali',
      mode: 'none',
      anchorIso: todayIso,
      startIso: null,
      endIso: null,
    },
    gregorianFilter: {
      calendar: 'gregorian',
      mode: 'none',
      anchorIso: todayIso,
      startIso: null,
      endIso: null,
    },
    showCompleted: true,
  };
}

/** Collects projectId plus all nested descendant project IDs */
export function getProjectSubtreeIds(projectId: string, projects: Project[]): Set<string> {
  const result = new Set<string>([projectId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const p of projects) {
      if (p.parentId && result.has(p.parentId) && !result.has(p.id)) {
        result.add(p.id);
        changed = true;
      }
    }
  }
  return result;
}

export function resolveDateFilterBounds(
  filter: CalendarDateFilter
): { startIso: string; endIso: string } | null {
  if (filter.mode === 'none') return null;
  if (filter.mode === 'range') {
    if (!filter.startIso && !filter.endIso) return null;
    const start = filter.startIso ?? '0000-01-01';
    const end = filter.endIso ?? '9999-12-31';
    return start <= end ? { startIso: start, endIso: end } : { startIso: end, endIso: start };
  }
  return getCalendarRange(filter.calendar, filter.mode, filter.anchorIso);
}

export function matchesSmartList(task: Task, smartList: SmartListId, todayIso: string): boolean {
  const tomorrowIso = addDays(todayIso, 1);
  if (smartList === 'archived') {
    return task.archived;
  }
  if (task.archived) return false;

  switch (smartList) {
    case 'all':
      return true;
    case 'inbox':
      return !task.completed && task.projectId === null;
    case 'today':
      return !task.completed && (task.dueDate === todayIso || task.scheduledDate === todayIso);
    case 'tomorrow':
      return !task.completed && (task.dueDate === tomorrowIso || task.scheduledDate === tomorrowIso);
    case 'upcoming':
      return !task.completed && task.dueDate !== null && task.dueDate >= todayIso;
    case 'overdue':
      return !task.completed && task.dueDate !== null && task.dueDate < todayIso;
    case 'nodate':
      return !task.completed && task.dueDate === null && task.scheduledDate === null;
    case 'completed':
      return task.completed;
    default:
      return true;
  }
}

export function getSmartListCounts(tasks: Task[], todayIso = getTodayIso()): Record<SmartListId, number> {
  const lists: SmartListId[] = [
    'inbox',
    'today',
    'tomorrow',
    'upcoming',
    'overdue',
    'nodate',
    'completed',
    'archived',
    'all',
  ];
  const counts = {} as Record<SmartListId, number>;
  for (const id of lists) {
    counts[id] = tasks.filter((t) => matchesSmartList(t, id, todayIso)).length;
  }
  return counts;
}

export function filterTasks(
  tasks: Task[],
  filters: FilterState,
  projects: Project[],
  todayIso = getTodayIso()
): Task[] {
  const query = filters.search.trim().toLowerCase();
  const projectSubtree = filters.projectId ? getProjectSubtreeIds(filters.projectId, projects) : null;
  const jalaliBounds = resolveDateFilterBounds(filters.jalaliFilter);
  const gregorianBounds = resolveDateFilterBounds(filters.gregorianFilter);

  return tasks
    .filter((task) => {
      // Archived visibility
      if (filters.smartList === 'archived') {
        if (!task.archived) return false;
      } else if (task.archived) {
        return false;
      }

      // Smart List
      if (filters.smartList && filters.smartList !== 'all' && filters.smartList !== 'archived') {
        if (!matchesSmartList(task, filters.smartList, todayIso)) return false;
      }

      // Show completed toggle (ignored when explicitly viewing Completed smart list)
      if (!filters.showCompleted && filters.smartList !== 'completed' && task.completed) {
        return false;
      }

      // Project filter (includes nested children)
      if (projectSubtree) {
        if (!task.projectId || !projectSubtree.has(task.projectId)) return false;
      }

      // Multi-tag filter (task must contain all selected tags)
      if (filters.tagIds.length > 0) {
        for (const tagId of filters.tagIds) {
          if (!task.tagIds.includes(tagId)) return false;
        }
      }

      // Priority filter
      if (filters.priorities.length > 0 && !filters.priorities.includes(task.priority)) {
        return false;
      }

      // Status column filter
      if (
        filters.statusColumnIds.length > 0 &&
        !filters.statusColumnIds.includes(task.statusColumnId)
      ) {
        return false;
      }

      // Dual-Calendar Date Filters (matches dueDate or scheduledDate)
      const effectiveDate = task.dueDate ?? task.scheduledDate;
      if (jalaliBounds) {
        if (!effectiveDate) return false;
        if (effectiveDate < jalaliBounds.startIso || effectiveDate > jalaliBounds.endIso) {
          return false;
        }
      }
      if (gregorianBounds) {
        if (!effectiveDate) return false;
        if (effectiveDate < gregorianBounds.startIso || effectiveDate > gregorianBounds.endIso) {
          return false;
        }
      }

      // Instant Full-Text Search
      if (query) {
        const haystack = [
          task.title,
          task.description,
          task.notes,
          ...task.subtasks.map((s) => s.title),
          ...task.links.map((l) => `${l.label} ${l.url}`),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    })
    .sort((a, b) => {
      // Completed tasks sink to bottom
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      // Earlier due dates first
      if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) {
        return a.dueDate.localeCompare(b.dueDate);
      }
      if (a.dueDate && !b.dueDate) return -1;
      if (!a.dueDate && b.dueDate) return 1;
      // Higher priority first
      return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
    });
}

export interface TaskGroup {
  key: string;
  label: string;
  prefix?: string;
  dateLabel?: string;
  isOverdue?: boolean;
  color?: string;
  tasks: Task[];
}

export function groupTasks(
  tasks: Task[],
  groupBy: GroupBy,
  projects: Project[],
  tags: Tag[],
  lang: Language,
  _persianDigits = false,
  todayIso = getTodayIso()
): TaskGroup[] {
  if (groupBy === 'none') {
    return [{ key: 'all', label: lang === 'fa' ? 'همه کارها' : 'All Tasks', tasks }];
  }

  const groups = new Map<string, TaskGroup>();

  if (groupBy === 'priority') {
    const labels: Record<Priority, { en: string; fa: string; color: string }> = {
      P1: { en: 'P1 · Urgent', fa: 'P1 · فوری', color: '#E15B64' },
      P2: { en: 'P2 · High', fa: 'P2 · بالا', color: '#D99B38' },
      P3: { en: 'P3 · Medium', fa: 'P3 · متوسط', color: '#7C8DB5' },
      P4: { en: 'P4 · Low', fa: 'P4 · پایین', color: '#6B7280' },
    };
    (['P1', 'P2', 'P3', 'P4'] as Priority[]).forEach((p) => {
      const list = tasks.filter((t) => t.priority === p);
      if (list.length > 0) {
        groups.set(p, {
          key: p,
          label: lang === 'fa' ? labels[p].fa : labels[p].en,
          color: labels[p].color,
          tasks: list,
        });
      }
    });
    return Array.from(groups.values());
  }

  if (groupBy === 'project') {
    const projectMap = new Map(projects.map((p) => [p.id, p]));
    for (const task of tasks) {
      const key = task.projectId ?? '__inbox__';
      if (!groups.has(key)) {
        const proj = task.projectId ? projectMap.get(task.projectId) : null;
        groups.set(key, {
          key,
          label: proj
            ? lang === 'fa' && proj.nameFa
              ? proj.nameFa
              : proj.name
            : lang === 'fa'
              ? 'صندوق ورودی (بدون پروژه)'
              : 'Inbox (No Project)',
          color: proj?.color ?? '#6B7280',
          tasks: [],
        });
      }
      groups.get(key)!.tasks.push(task);
    }
    return Array.from(groups.values());
  }

  if (groupBy === 'tag') {
    const tagMap = new Map(tags.map((t) => [t.id, t]));
    for (const task of tasks) {
      if (task.tagIds.length === 0) {
        const key = '__untagged__';
        if (!groups.has(key)) {
          groups.set(key, {
            key,
            label: lang === 'fa' ? 'بدون برچسب' : 'Untagged',
            color: '#6B7280',
            tasks: [],
          });
        }
        groups.get(key)!.tasks.push(task);
      } else {
        for (const tagId of task.tagIds) {
          const tag = tagMap.get(tagId);
          if (!tag) continue;
          if (!groups.has(tagId)) {
            groups.set(tagId, {
              key: tagId,
              label: lang === 'fa' && tag.nameFa ? tag.nameFa : tag.name,
              color: tag.color,
              tasks: [],
            });
          }
          groups.get(tagId)!.tasks.push(task);
        }
      }
    }
    return Array.from(groups.values());
  }

  // Group by date (simultaneous Jalali | Gregorian headers, Today & Tomorrow prioritized cleanly)
  const tomorrowIso = addDays(todayIso, 1);
  const hasActive = tasks.some((t) => !t.completed);
  const completedBucket: Task[] = [];

  for (const task of tasks) {
    if (hasActive && task.completed) {
      completedBucket.push(task);
      continue;
    }
    const key = task.dueDate ?? '__nodate__';
    if (!groups.has(key)) {
      if (!task.dueDate) {
        groups.set(key, {
          key,
          label: lang === 'fa' ? 'بدون تاریخ سررسید' : 'No Due Date',
          tasks: [],
        });
      } else {
        const dual = formatDualDate(task.dueDate, { style: 'compact', lang, persianDigits: false });
        let prefix: string | undefined;
        let isOverdue = false;
        if (task.dueDate === todayIso) {
          prefix = lang === 'fa' ? 'امروز' : 'Today';
        } else if (task.dueDate === tomorrowIso) {
          prefix = lang === 'fa' ? 'فردا' : 'Tomorrow';
        } else if (task.dueDate < todayIso) {
          prefix = lang === 'fa' ? 'عقب‌افتاده' : 'Earlier / Overdue';
          isOverdue = true;
        }
        groups.set(key, {
          key,
          label: prefix ? `${prefix} · ${dual}` : dual,
          prefix,
          dateLabel: dual,
          isOverdue,
          tasks: [],
        });
      }
    }
    groups.get(key)!.tasks.push(task);
  }

  const rankGroup = (g: TaskGroup): number => {
    if (g.key === todayIso) return 0;
    if (g.key === tomorrowIso) return 1;
    if (g.isOverdue) return 2;
    if (g.key === '__nodate__') return 4;
    return 3; // upcoming future dates
  };

  const ordered = Array.from(groups.values()).sort((a, b) => {
    const rDiff = rankGroup(a) - rankGroup(b);
    if (rDiff !== 0) return rDiff;
    return a.key.localeCompare(b.key);
  });

  if (completedBucket.length > 0) {
    ordered.push({
      key: '__completed__',
      label: lang === 'fa' ? 'تکمیل‌شده' : 'Completed',
      tasks: completedBucket,
    });
  }

  return ordered;
}

export function getSubtaskProgress(task: Task): { completed: number; total: number; percent: number } {
  const total = task.subtasks.length;
  if (total === 0) return { completed: 0, total: 0, percent: 0 };
  const completed = task.subtasks.filter((s) => s.completed).length;
  return { completed, total, percent: Math.round((completed / total) * 100) };
}

export function getTaskBlockingState(
  task: Task,
  allTasks: Task[]
): { activeBlockers: Task[]; blockingTasks: Task[]; isBlocked: boolean } {
  const map = new Map(allTasks.map((t) => [t.id, t]));
  const activeBlockers = task.blockedBy
    .map((id) => map.get(id))
    .filter((t): t is Task => Boolean(t && !t.completed && !t.archived));
  const blockingTasks = allTasks.filter(
    (other) => !other.archived && other.blockedBy.includes(task.id)
  );
  return {
    activeBlockers,
    blockingTasks,
    isBlocked: activeBlockers.length > 0,
  };
}

export type EisenhowerQuadrant = 'q1' | 'q2' | 'q3' | 'q4';

export function getEisenhowerQuadrant(task: Task, todayIso = getTodayIso()): EisenhowerQuadrant {
  const soonIso = addDays(todayIso, 2);
  const urgent =
    task.isUrgent !== undefined
      ? task.isUrgent
      : task.priority === 'P1' || (task.dueDate !== null && task.dueDate <= soonIso);
  const important =
    task.isImportant !== undefined
      ? task.isImportant
      : task.priority === 'P1' || task.priority === 'P2';

  if (urgent && important) return 'q1'; // Do First
  if (!urgent && important) return 'q2'; // Schedule
  if (urgent && !important) return 'q3'; // Delegate
  return 'q4'; // Eliminate / Later
}

export interface AnalyticsSummary {
  totalActive: number;
  totalCompleted: number;
  completionRate: number;
  overdueCount: number;
  currentStreakDays: number;
  totalFocusMinutes: number;
  totalEstimatedMinutes: number;
  totalActualMinutes: number;
  dailyActivity: Array<{
    dateIso: string;
    label: string;
    completed: number;
    overdue: number;
    focusMinutes: number;
  }>;
  timeByProject: Array<{
    projectId: string;
    name: string;
    color: string;
    actualMinutes: number;
    estimatedMinutes: number;
    taskCount: number;
  }>;
}

export function computeAnalytics(
  tasks: Task[],
  projects: Project[],
  sessions: PomodoroSession[],
  todayIso = getTodayIso(),
  lang: Language = 'en',
  persianDigits = true
): AnalyticsSummary {
  const visibleTasks = tasks.filter((t) => !t.archived);
  const completedTasks = visibleTasks.filter((t) => t.completed);
  const activeTasks = visibleTasks.filter((t) => !t.completed);
  const overdueTasks = activeTasks.filter((t) => t.dueDate !== null && t.dueDate < todayIso);

  const completionRate =
    visibleTasks.length > 0 ? Math.round((completedTasks.length / visibleTasks.length) * 100) : 0;

  // Productivity Streak: consecutive days ending today (or yesterday) with >= 1 completed task or focus session
  const productiveDays = new Set<string>();
  completedTasks.forEach((t) => {
    if (t.completedAt) productiveDays.add(t.completedAt);
  });
  sessions.forEach((s) => {
    if (s.minutes > 0) productiveDays.add(s.dateIso);
  });

  let streak = 0;
  let cursor = productiveDays.has(todayIso) ? todayIso : addDays(todayIso, -1);
  while (productiveDays.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  // Last 14 days daily completion, focus minutes, and overdue trend
  const dailyActivity = [];
  for (let i = 13; i >= 0; i--) {
    const dayIso = addDays(todayIso, -i);
    const completedOnDay = completedTasks.filter((t) => t.completedAt === dayIso).length;
    const overdueOnDay = visibleTasks.filter(
      (t) =>
        t.dueDate !== null &&
        t.dueDate < dayIso &&
        (!t.completed || (t.completedAt !== null && t.completedAt > dayIso))
    ).length;
    const focusMinutes = sessions
      .filter((s) => s.dateIso === dayIso)
      .reduce((sum, s) => sum + s.minutes, 0);

    const dual = formatDualDate(dayIso, { style: 'compact', lang, persianDigits });
    const [jalaliPart, gregPart] = dual.split(' | ');
    const shortJalali = jalaliPart.slice(5); // MM/DD
    const shortGreg = gregPart.split(',')[0]; // e.g. Dec 8

    dailyActivity.push({
      dateIso: dayIso,
      label: `${shortJalali} · ${shortGreg}`,
      completed: completedOnDay,
      overdue: overdueOnDay,
      focusMinutes,
    });
  }

  // Time spent per project
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const projectAgg = new Map<
    string,
    { name: string; color: string; actualMinutes: number; estimatedMinutes: number; taskCount: number }
  >();

  for (const t of visibleTasks) {
    const pid = t.projectId ?? '__inbox__';
    const proj = t.projectId ? projectMap.get(t.projectId) : null;
    if (!projectAgg.has(pid)) {
      projectAgg.set(pid, {
        name: proj
          ? lang === 'fa' && proj.nameFa
            ? proj.nameFa
            : proj.name
          : lang === 'fa'
            ? 'صندوق ورودی'
            : 'Inbox',
        color: proj?.color ?? '#64748B',
        actualMinutes: 0,
        estimatedMinutes: 0,
        taskCount: 0,
      });
    }
    const entry = projectAgg.get(pid)!;
    entry.actualMinutes += t.actualMinutes;
    entry.estimatedMinutes += t.estimatedMinutes;
    entry.taskCount += 1;
  }

  const timeByProject = Array.from(projectAgg.entries())
    .map(([projectId, val]) => ({ projectId, ...val }))
    .sort((a, b) => b.actualMinutes - a.actualMinutes);

  const totalFocusMinutes = sessions.reduce((sum, s) => sum + s.minutes, 0);
  const totalEstimatedMinutes = visibleTasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);
  const totalActualMinutes = visibleTasks.reduce((sum, t) => sum + t.actualMinutes, 0);

  return {
    totalActive: activeTasks.length,
    totalCompleted: completedTasks.length,
    completionRate,
    overdueCount: overdueTasks.length,
    currentStreakDays: streak,
    totalFocusMinutes,
    totalEstimatedMinutes,
    totalActualMinutes,
    dailyActivity,
    timeByProject,
  };
}
