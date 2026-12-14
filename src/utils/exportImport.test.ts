import test from 'node:test';
import assert from 'node:assert/strict';
import type { Task } from '../types';
import {
  exportTasksToCsv,
  exportWorkspaceToJson,
  importTasksFromCsv,
  parseWorkspaceFromJson,
} from './exportImport';

const SAMPLE_TASK: Task = {
  id: 't-export-1',
  title: 'Prepare "Q4, Azar" report',
  description: 'Line 1\nLine 2',
  notes: 'Note with, comma',
  statusColumnId: 'col-inprogress',
  completed: false,
  completedAt: null,
  archived: false,
  priority: 'P1',
  projectId: 'p-work',
  tagIds: ['tag-1', 'tag-2'],
  dueDate: '2026-12-08',
  scheduledDate: '2026-12-08',
  reminderAt: '2026-12-08T09:30',
  reminderSnoozedUntil: null,
  recurrence: null,
  subtasks: [],
  links: [],
  blockedBy: [],
  estimatedMinutes: 60,
  actualMinutes: 25,
  createdAt: '2026-12-01',
  updatedAt: '2026-12-08',
};

test('JSON export and import preserve full workspace snapshot', () => {
  const json = exportWorkspaceToJson({
    tasks: [SAMPLE_TASK],
    projects: [],
    tags: [],
    columns: [],
    savedFilters: [],
    pomodoroSessions: [],
  });
  const parsed = parseWorkspaceFromJson(json);
  assert.equal(parsed.tasks.length, 1);
  assert.equal(parsed.tasks[0].title, SAMPLE_TASK.title);
  assert.equal(parsed.tasks[0].dueDate, '2026-12-08');
});

test('CSV export and import preserve quotes, commas, newlines, and tags', () => {
  const csv = exportTasksToCsv([SAMPLE_TASK]);
  assert.equal(csv.includes('1405/09/17 | Dec 8, 2026'), true);
  const imported = importTasksFromCsv(csv);
  assert.equal(imported.length, 1);
  assert.equal(imported[0].title, SAMPLE_TASK.title);
  assert.equal(imported[0].description, SAMPLE_TASK.description);
  assert.equal(imported[0].notes, SAMPLE_TASK.notes);
  assert.deepEqual(imported[0].tagIds, ['tag-1', 'tag-2']);
  assert.equal(imported[0].priority, 'P1');
});
