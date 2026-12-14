import test from 'node:test';
import assert from 'node:assert/strict';
import type { Project, Task } from '../types';
import {
  computeAnalytics,
  createDefaultFilterState,
  filterTasks,
  getEisenhowerQuadrant,
  getProjectSubtreeIds,
  getTaskBlockingState,
} from './taskFilters';

const PROJECTS: Project[] = [
  { id: 'p-work', name: 'Work', color: '#2563EB', parentId: null },
  { id: 'p-eng', name: 'Engineering', color: '#0EA5E9', parentId: 'p-work' },
  { id: 'p-personal', name: 'Personal', color: '#16A34A', parentId: null },
];

const TODAY = '2026-12-08';

function makeTask(overrides: Partial<Task>): Task {
  return {
    id: 't-1',
    title: 'Sample Task',
    description: '',
    notes: '',
    statusColumnId: 'col-todo',
    completed: false,
    completedAt: null,
    archived: false,
    priority: 'P3',
    projectId: null,
    tagIds: [],
    dueDate: null,
    scheduledDate: null,
    reminderAt: null,
    reminderSnoozedUntil: null,
    recurrence: null,
    subtasks: [],
    links: [],
    blockedBy: [],
    estimatedMinutes: 30,
    actualMinutes: 0,
    createdAt: TODAY,
    updatedAt: TODAY,
    ...overrides,
  };
}

test('nested project filter includes child project tasks', () => {
  const subtree = getProjectSubtreeIds('p-work', PROJECTS);
  assert.equal(subtree.has('p-work'), true);
  assert.equal(subtree.has('p-eng'), true);
  assert.equal(subtree.has('p-personal'), false);

  const tasks = [
    makeTask({ id: 't1', projectId: 'p-eng', title: 'Child task' }),
    makeTask({ id: 't2', projectId: 'p-personal', title: 'Other task' }),
  ];
  const filters = { ...createDefaultFilterState(TODAY), projectId: 'p-work' };
  const result = filterTasks(tasks, filters, PROJECTS, TODAY);
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 't1');
});

test('dual-calendar Jalali month filter vs Gregorian month filter yields distinct accurate subsets', () => {
  // 2026-11-25 is 1405/09/04 (in Azar 1405, NOT in Dec 2026)
  // 2026-12-25 is 1405/10/04 (in Dec 2026, NOT in Azar 1405)
  // 2026-12-08 is 1405/09/17 (in BOTH Azar 1405 and Dec 2026)
  const tasks = [
    makeTask({ id: 'azar-only', dueDate: '2026-11-25' }),
    makeTask({ id: 'both', dueDate: '2026-12-08' }),
    makeTask({ id: 'dec-only', dueDate: '2026-12-25' }),
  ];

  const jalaliMonthFilter = {
    ...createDefaultFilterState(TODAY),
    jalaliFilter: {
      calendar: 'jalali' as const,
      mode: 'month' as const,
      anchorIso: TODAY,
      startIso: null,
      endIso: null,
    },
  };
  const jalaliResult = filterTasks(tasks, jalaliMonthFilter, PROJECTS, TODAY);
  assert.deepEqual(
    jalaliResult.map((t) => t.id),
    ['azar-only', 'both']
  );

  const gregMonthFilter = {
    ...createDefaultFilterState(TODAY),
    gregorianFilter: {
      calendar: 'gregorian' as const,
      mode: 'month' as const,
      anchorIso: TODAY,
      startIso: null,
      endIso: null,
    },
  };
  const gregResult = filterTasks(tasks, gregMonthFilter, PROJECTS, TODAY);
  assert.deepEqual(
    gregResult.map((t) => t.id),
    ['both', 'dec-only']
  );
});

test('dependency blocking state and Eisenhower quadrant classification work accurately', () => {
  const blocker = makeTask({ id: 'b1', title: 'Blocker', completed: false, priority: 'P1', dueDate: TODAY });
  const dependent = makeTask({ id: 'd1', title: 'Dependent', blockedBy: ['b1'], priority: 'P2', dueDate: '2026-12-20' });

  const state = getTaskBlockingState(dependent, [blocker, dependent]);
  assert.equal(state.isBlocked, true);
  assert.equal(state.activeBlockers.length, 1);

  assert.equal(getEisenhowerQuadrant(blocker, TODAY), 'q1'); // Urgent + Important
  assert.equal(getEisenhowerQuadrant(dependent, TODAY), 'q2'); // Not urgent + Important
});

test('analytics calculates completion rate, streak, and overdue count', () => {
  const tasks = [
    makeTask({ id: 't1', completed: true, completedAt: '2026-12-08', actualMinutes: 50, projectId: 'p-work' }),
    makeTask({ id: 't2', completed: true, completedAt: '2026-12-07', actualMinutes: 25, projectId: 'p-work' }),
    makeTask({ id: 't3', completed: false, dueDate: '2026-12-05', projectId: 'p-personal' }),
    makeTask({ id: 't4', completed: false, dueDate: '2026-12-10', projectId: 'p-personal' }),
  ];
  const analytics = computeAnalytics(tasks, PROJECTS, [], TODAY);
  assert.equal(analytics.completionRate, 50);
  assert.equal(analytics.overdueCount, 1);
  assert.equal(analytics.currentStreakDays, 2);
  assert.equal(analytics.totalActualMinutes, 75);
});
