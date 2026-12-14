import type { Priority, Task, WorkspaceSnapshot } from '../types';
import { formatDualDate, getTodayIso } from './calendar';

export function exportWorkspaceToJson(snapshot: WorkspaceSnapshot): string {
  return JSON.stringify(
    {
      app: 'Doran',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      ...snapshot,
    },
    null,
    2
  );
}

export function parseWorkspaceFromJson(jsonText: string): WorkspaceSnapshot {
  const parsed = JSON.parse(jsonText);
  if (!parsed || !Array.isArray(parsed.tasks)) {
    throw new Error('Invalid backup JSON: missing tasks array');
  }
  return {
    tasks: parsed.tasks,
    projects: Array.isArray(parsed.projects) ? parsed.projects : [],
    tags: Array.isArray(parsed.tags) ? parsed.tags : [],
    columns: Array.isArray(parsed.columns) ? parsed.columns : [],
    savedFilters: Array.isArray(parsed.savedFilters) ? parsed.savedFilters : [],
    pomodoroSessions: Array.isArray(parsed.pomodoroSessions) ? parsed.pomodoroSessions : [],
  };
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const CSV_HEADERS = [
  'id',
  'title',
  'description',
  'priority',
  'completed',
  'statusColumnId',
  'projectId',
  'dueDate',
  'dueDateDual',
  'scheduledDate',
  'reminderAt',
  'estimatedMinutes',
  'actualMinutes',
  'tagIds',
  'notes',
] as const;

export function exportTasksToCsv(tasks: Task[]): string {
  const rows = [CSV_HEADERS.join(',')];
  for (const t of tasks) {
    rows.push(
      [
        t.id,
        t.title,
        t.description,
        t.priority,
        t.completed ? 'true' : 'false',
        t.statusColumnId,
        t.projectId ?? '',
        t.dueDate ?? '',
        t.dueDate ? formatDualDate(t.dueDate) : '',
        t.scheduledDate ?? '',
        t.reminderAt ?? '',
        t.estimatedMinutes,
        t.actualMinutes,
        t.tagIds.join(';'),
        t.notes,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }
  return rows.join('\n');
}

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i];
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

export function importTasksFromCsv(csvText: string, defaultColumnId = 'col-todo'): Task[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) {
    throw new Error('CSV must include a header row and at least one task row');
  }
  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const idx = (name: string) => headers.indexOf(name.toLowerCase());
  const titleIdx = idx('title');
  if (titleIdx === -1) {
    throw new Error('CSV is missing a required "title" column');
  }

  const today = getTodayIso();
  const validPriorities: Priority[] = ['P1', 'P2', 'P3', 'P4'];

  return rows.slice(1).map((cols, i) => {
    const get = (name: string) => {
      const k = idx(name);
      return k >= 0 ? (cols[k] ?? '').trim() : '';
    };
    const rawPriority = get('priority').toUpperCase() as Priority;
    const priority: Priority = validPriorities.includes(rawPriority) ? rawPriority : 'P3';
    const completed = get('completed').toLowerCase() === 'true';
    const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(get('dueDate')) ? get('dueDate') : null;
    const scheduledDate = /^\d{4}-\d{2}-\d{2}$/.test(get('scheduledDate'))
      ? get('scheduledDate')
      : null;

    return {
      id: get('id') || `csv-${Date.now()}-${i}`,
      title: get('title') || `Imported Task ${i + 1}`,
      description: get('description'),
      notes: get('notes'),
      statusColumnId: get('statusColumnId') || defaultColumnId,
      completed,
      completedAt: completed ? today : null,
      archived: false,
      priority,
      projectId: get('projectId') || null,
      tagIds: get('tagIds') ? get('tagIds').split(';').filter(Boolean) : [],
      dueDate,
      scheduledDate,
      reminderAt: get('reminderAt') || null,
      reminderSnoozedUntil: null,
      recurrence: null,
      subtasks: [],
      links: [],
      blockedBy: [],
      estimatedMinutes: Math.max(0, Number(get('estimatedMinutes')) || 30),
      actualMinutes: Math.max(0, Number(get('actualMinutes')) || 0),
      createdAt: today,
      updatedAt: today,
    };
  });
}
