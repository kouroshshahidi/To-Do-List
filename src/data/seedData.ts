import type { KanbanColumn, WorkspaceSnapshot } from '../types';

export const DEFAULT_KANBAN_COLUMNS: KanbanColumn[] = [
  { id: 'col-backlog', title: 'Backlog', titleFa: 'در انتظار', color: '#6B7280' },
  { id: 'col-todo', title: 'To Do', titleFa: 'برای انجام', color: '#6D7FA3' },
  { id: 'col-inprogress', title: 'In Progress', titleFa: 'در حال انجام', color: '#D99B38' },
  { id: 'col-done', title: 'Done', titleFa: 'تکمیل‌شده', color: '#10B981', isDoneColumn: true },
];

export function buildEmptyWorkspace(): WorkspaceSnapshot {
  return {
    tasks: [],
    projects: [],
    tags: [],
    columns: DEFAULT_KANBAN_COLUMNS.map((col) => ({ ...col })),
    savedFilters: [],
    pomodoroSessions: [],
  };
}
