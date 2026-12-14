import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Archive,
  ArchiveRestore,
  Bell,
  Calendar,
  CalendarClock,
  Clock,
  Copy,
  ExternalLink,
  Flag,
  Folder,
  Layers,
  Link2,
  Lock,
  Plus,
  Repeat,
  StickyNote,
  Tag as TagIcon,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import type { CalendarSystem, Priority, RecurrenceFrequency, RecurrenceRule } from '../types';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import {
  describeRecurrence,
  formatDualDate,
  formatDualDateTime,
  WEEKDAY_NAMES_EN,
  WEEKDAY_NAMES_FA,
} from '../utils/calendar';
import { getSubtaskProgress, getTaskBlockingState } from '../utils/taskFilters';
import { MarkdownPreview } from '../utils/markdown';
import { backdropVariants, SPRING_DRAWER } from '../utils/motion';
import { DualDatePicker } from './DualDatePicker';
import { AnimatedCheckbox, PRIORITY_STYLE } from './TaskIndicators';

export function TaskDetailDrawer() {
  const {
    tasks,
    projects,
    tags,
    columns,
    selectedTaskId,
    settings,
    setSelectedTaskId,
    updateTask,
    toggleTaskComplete,
    duplicateTask,
    archiveTask,
    deleteTask,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    openFocusMode,
  } = useAppStore();

  const t = getTranslations(settings.language);
  const task = tasks.find((tk) => tk.id === selectedTaskId);

  const [descTab, setDescTab] = useState<'write' | 'preview'>('write');
  const [newSubtask, setNewSubtask] = useState('');
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [notifStatus, setNotifStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedTaskId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedTaskId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedTaskId, setSelectedTaskId]);

  const isRtl = settings.language === 'fa';
  const progress = task ? getSubtaskProgress(task) : { completed: 0, total: 0, percent: 0 };
  const blockingState = task
    ? getTaskBlockingState(task, tasks)
    : { isBlocked: false, activeBlockers: [], blockingTasks: [] };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !newSubtask.trim()) return;
    addSubtask(task.id, newSubtask);
    setNewSubtask('');
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!task) return;
    const rawUrl = newLinkUrl.trim();
    if (!rawUrl) return;
    const safeUrl = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const label = newLinkLabel.trim() || safeUrl;
    updateTask(task.id, {
      links: [...task.links, { id: `lnk-${Date.now()}`, label, url: safeUrl }],
    });
    setNewLinkLabel('');
    setNewLinkUrl('');
  };

  const toggleTagOnTask = (tagId: string) => {
    if (!task) return;
    const has = task.tagIds.includes(tagId);
    updateTask(task.id, {
      tagIds: has ? task.tagIds.filter((id) => id !== tagId) : [...task.tagIds, tagId],
    });
  };

  const handleReminderTimeChange = (timeVal: string) => {
    if (!task) return;
    if (!timeVal) {
      updateTask(task.id, { reminderAt: null, reminderDismissed: false });
      return;
    }
    const baseDate = task.dueDate ?? task.scheduledDate ?? new Date().toISOString().slice(0, 10);
    updateTask(task.id, { reminderAt: `${baseDate}T${timeVal}`, reminderDismissed: false });
  };

  const requestNotificationPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setNotifStatus('Unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
  };

  const updateRecurrence = (patch: Partial<RecurrenceRule> | null) => {
    if (!task) return;
    if (patch === null) {
      updateTask(task.id, { recurrence: null });
      return;
    }
    const base: RecurrenceRule = task.recurrence ?? {
      calendar: settings.defaultCalendar,
      frequency: 'monthly',
      interval: 1,
      dayOfMonth: 1,
      daysOfWeek: [1],
    };
    updateTask(task.id, { recurrence: { ...base, ...patch } });
  };

  const toggleRecurrenceWeekday = (dayIdx: number) => {
    if (!task) return;
    const current = task.recurrence?.daysOfWeek ?? [];
    const next = current.includes(dayIdx)
      ? current.filter((d) => d !== dayIdx)
      : [...current, dayIdx];
    updateRecurrence({ daysOfWeek: next.length > 0 ? next : [dayIdx] });
  };

  const reminderTimePart = task?.reminderAt ? task.reminderAt.split('T')[1]?.slice(0, 5) ?? '' : '';

  const priorityOptions: Array<{ id: Priority; label: string }> = [
    { id: 'P1', label: t.p1 },
    { id: 'P2', label: t.p2 },
    { id: 'P3', label: t.p3 },
    { id: 'P4', label: t.p4 },
  ];

  const availableBlockers = task
    ? tasks.filter(
        (other) => other.id !== task.id && !other.archived && !task.blockedBy.includes(other.id)
      )
    : [];

  return (
    <AnimatePresence>
      {task && (
        <motion.div
          key="task-detail-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={task.title}
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-40 flex justify-end bg-black/50 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedTaskId(null);
          }}
        >
          <motion.div
            key="task-detail-panel"
            initial={{ x: isRtl ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: isRtl ? '-100%' : '100%' }}
            transition={SPRING_DRAWER}
            className="w-full max-w-xl h-full bg-[var(--bg-surface)] border-s border-[var(--border-hairline)] shadow-2xl flex flex-col"
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-[var(--border-hairline)]">
              <div className="flex items-center gap-2.5">
                <AnimatedCheckbox
                  checked={task.completed}
                  onChange={() => toggleTaskComplete(task.id)}
                  ariaLabel={task.completed ? 'Mark incomplete' : 'Mark complete'}
                />
                <button
                  type="button"
                  onClick={() => openFocusMode(task.id)}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)] hover:opacity-90 transition-all duration-150 active:scale-[0.97] cursor-pointer"
                >
                  <Timer className="w-3.5 h-3.5" />
                  <span>{t.startFocus}</span>
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => duplicateTask(task.id)}
                  aria-label={t.duplicate}
                  title={t.duplicate}
                  className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-all duration-150 active:scale-[0.94] cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => archiveTask(task.id, !task.archived)}
                  aria-label={task.archived ? t.unarchive : t.archive}
                  title={task.archived ? t.unarchive : t.archive}
                  className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-all duration-150 active:scale-[0.94] cursor-pointer"
                >
                  {task.archived ? <ArchiveRestore className="w-4 h-4" /> : <Archive className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => deleteTask(task.id)}
                  aria-label={t.delete}
                  title={t.delete}
                  className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[#E15B64] hover:bg-[var(--bg-surface-hover)] transition-all duration-150 active:scale-[0.94] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTaskId(null)}
                  aria-label={t.close}
                  className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-all duration-150 active:scale-[0.94] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Task Title */}
          <div>
            <input
              type="text"
              value={task.title}
              onChange={(e) => updateTask(task.id, { title: e.target.value })}
              placeholder={t.taskTitlePlaceholder}
              aria-label={t.taskTitlePlaceholder}
              className={`w-full text-lg font-display font-semibold bg-transparent border-0 focus:outline-none focus:ring-0 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] ${
                task.completed ? 'line-through opacity-55' : ''
              }`}
            />
            {task.dueDate && (
              <div className="mt-1 text-xs font-mono-num text-[var(--text-muted)]" dir="ltr">
                {formatDualDate(task.dueDate, { style: 'long', lang: settings.language })}
              </div>
            )}
          </div>

          {/* Notion / Linear-style Borderless Property List */}
          <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
            {/* Priority */}
            <div className="grid grid-cols-[130px_1fr] items-center gap-2 py-2">
              <label
                htmlFor="detail-priority"
                className="flex items-center gap-2 text-xs text-[var(--text-muted)]"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{t.priority}</span>
              </label>
              <div className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-[var(--bg-surface-hover)] transition-colors">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${PRIORITY_STYLE[task.priority].dot}`}
                  aria-hidden="true"
                />
                <select
                  id="detail-priority"
                  value={task.priority}
                  onChange={(e) => updateTask(task.id, { priority: e.target.value as Priority })}
                  className="w-full text-xs font-medium bg-transparent text-[var(--text-primary)] focus:outline-none cursor-pointer"
                >
                  {priorityOptions.map((p) => (
                    <option key={p.id} value={p.id} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Status */}
            <div className="grid grid-cols-[130px_1fr] items-center gap-2 py-2">
              <label
                htmlFor="detail-status"
                className="flex items-center gap-2 text-xs text-[var(--text-muted)]"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{t.status}</span>
              </label>
              <div className="px-2 py-1 rounded-lg hover:bg-[var(--bg-surface-hover)] transition-colors">
                <select
                  id="detail-status"
                  value={task.statusColumnId}
                  onChange={(e) => updateTask(task.id, { statusColumnId: e.target.value })}
                  className="w-full text-xs font-medium bg-transparent text-[var(--text-primary)] focus:outline-none cursor-pointer"
                >
                  {columns.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                      {settings.language === 'fa' && c.titleFa ? c.titleFa : c.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Project */}
            <div className="grid grid-cols-[130px_1fr] items-center gap-2 py-2">
              <label
                htmlFor="detail-project"
                className="flex items-center gap-2 text-xs text-[var(--text-muted)]"
              >
                <Folder className="w-3.5 h-3.5" />
                <span>{t.projects}</span>
              </label>
              <div className="px-2 py-1 rounded-lg hover:bg-[var(--bg-surface-hover)] transition-colors">
                <select
                  id="detail-project"
                  value={task.projectId ?? ''}
                  onChange={(e) => updateTask(task.id, { projectId: e.target.value || null })}
                  className="w-full text-xs font-medium bg-transparent text-[var(--text-primary)] focus:outline-none cursor-pointer"
                >
                  <option value="" className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                    {t.inbox}
                  </option>
                  {projects.map((p) => {
                    const parent = p.parentId ? projects.find((x) => x.id === p.parentId) : null;
                    const pLabel = settings.language === 'fa' && p.nameFa ? p.nameFa : p.name;
                    const parentLabel = parent
                      ? settings.language === 'fa' && parent.nameFa
                        ? parent.nameFa
                        : parent.name
                      : null;
                    return (
                      <option
                        key={p.id}
                        value={p.id}
                        className="bg-[var(--bg-surface)] text-[var(--text-primary)]"
                      >
                        {parentLabel ? `${parentLabel} / ${pLabel}` : pLabel}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {/* Due Date */}
            <div className="grid grid-cols-[130px_1fr] items-center gap-2 py-1.5">
              <label
                htmlFor="detail-due-date"
                className="flex items-center gap-2 text-xs text-[var(--text-muted)]"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>{t.dueDate}</span>
              </label>
              <DualDatePicker
                id="detail-due-date"
                value={task.dueDate}
                onChange={(iso) => updateTask(task.id, { dueDate: iso })}
                defaultCalendar={settings.defaultCalendar}
                lang={settings.language}
                compact
                borderless
              />
            </div>

            {/* Scheduled Date */}
            <div className="grid grid-cols-[130px_1fr] items-center gap-2 py-1.5">
              <label
                htmlFor="detail-scheduled-date"
                className="flex items-center gap-2 text-xs text-[var(--text-muted)]"
              >
                <CalendarClock className="w-3.5 h-3.5" />
                <span>{t.scheduledDate}</span>
              </label>
              <DualDatePicker
                id="detail-scheduled-date"
                value={task.scheduledDate}
                onChange={(iso) => updateTask(task.id, { scheduledDate: iso })}
                defaultCalendar={settings.defaultCalendar}
                lang={settings.language}
                compact
                borderless
              />
            </div>

            {/* Reminder */}
            <div className="grid grid-cols-[130px_1fr] items-start gap-2 py-2">
              <label
                htmlFor="detail-reminder"
                className="flex items-center gap-2 text-xs text-[var(--text-muted)] pt-1"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>{t.reminder}</span>
              </label>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="detail-reminder"
                    type="time"
                    value={reminderTimePart}
                    onChange={(e) => handleReminderTimeChange(e.target.value)}
                    className="px-2 py-1 text-xs font-mono-num rounded-lg bg-transparent hover:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] focus:outline-none focus:bg-[var(--bg-surface-hover)]"
                  />
                  {task.reminderAt && (
                    <>
                      <span className="text-[11px] font-mono-num text-[var(--text-muted)]" dir="ltr">
                        {formatDualDateTime(task.reminderAt, { lang: settings.language })}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateTask(task.id, { reminderAt: null })}
                        aria-label="Clear reminder"
                        className="p-1 text-[var(--text-muted)] hover:text-[#E15B64]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={requestNotificationPermission}
                  className="px-2 text-[11px] font-medium text-[var(--accent-text)] hover:underline"
                >
                  {notifStatus ? `${t.reminder}: ${notifStatus}` : t.enableNotifications}
                </button>
              </div>
            </div>

            {/* Recurrence */}
            <div className="grid grid-cols-[130px_1fr] items-start gap-2 py-2">
              <span className="flex items-center gap-2 text-xs text-[var(--text-muted)] pt-1">
                <Repeat className="w-3.5 h-3.5" />
                <span>{t.recurrence}</span>
              </span>
              <div className="space-y-2">
                {task.recurrence ? (
                  <div className="flex items-center justify-between px-2 py-1">
                    <span className="text-xs font-medium text-[var(--accent-text)]">
                      {describeRecurrence(task.recurrence, settings.language)}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateRecurrence(null)}
                      className="text-[11px] text-[#E15B64] hover:underline"
                    >
                      {t.noRecurrence}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      updateRecurrence({
                        calendar: settings.defaultCalendar,
                        frequency: 'monthly',
                        interval: 1,
                        dayOfMonth: 1,
                      })
                    }
                    className="px-2 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] rounded-lg transition-colors"
                  >
                    + {t.recurrence}
                  </button>
                )}

                {task.recurrence && (
                  <div className="p-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] space-y-2.5">
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10.5px] text-[var(--text-muted)] mb-1">
                          {t.recurrenceCalendar}
                        </label>
                        <select
                          value={task.recurrence.calendar}
                          onChange={(e) =>
                            updateRecurrence({ calendar: e.target.value as CalendarSystem })
                          }
                          className="w-full px-2 py-1 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)]"
                        >
                          <option value="jalali">{t.jalaliCalendar}</option>
                          <option value="gregorian">{t.gregorianCalendar}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-[var(--text-muted)] mb-1">
                          {t.frequency}
                        </label>
                        <select
                          value={task.recurrence.frequency}
                          onChange={(e) =>
                            updateRecurrence({ frequency: e.target.value as RecurrenceFrequency })
                          }
                          className="w-full px-2 py-1 text-xs rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)]"
                        >
                          <option value="daily">{t.daily}</option>
                          <option value="weekly">{t.weekly}</option>
                          <option value="monthly">{t.monthly}</option>
                          <option value="yearly">{t.yearly}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-[var(--text-muted)] mb-1">
                          {t.interval}
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={30}
                          value={task.recurrence.interval}
                          onChange={(e) =>
                            updateRecurrence({ interval: Math.max(1, Number(e.target.value) || 1) })
                          }
                          className="w-full px-2 py-1 text-xs font-mono-num rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)]"
                        />
                      </div>
                    </div>

                    {task.recurrence.frequency === 'monthly' && (
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-[var(--text-muted)]">
                          {t.dayOfMonth}:
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={31}
                          value={task.recurrence.dayOfMonth ?? 1}
                          onChange={(e) =>
                            updateRecurrence({
                              dayOfMonth: Math.min(31, Math.max(1, Number(e.target.value) || 1)),
                            })
                          }
                          className="w-16 px-2 py-1 text-xs font-mono-num rounded-md border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)]"
                        />
                      </div>
                    )}

                    {task.recurrence.frequency === 'weekly' && (
                      <div className="space-y-1">
                        <span className="text-[10.5px] text-[var(--text-muted)]">{t.weekdays}</span>
                        <div className="flex flex-wrap gap-1">
                          {[6, 0, 1, 2, 3, 4, 5].map((dow) => {
                            const active = (task.recurrence?.daysOfWeek ?? []).includes(dow);
                            const label =
                              settings.language === 'fa'
                                ? WEEKDAY_NAMES_FA[dow].slice(0, 3)
                                : WEEKDAY_NAMES_EN[dow].slice(0, 3);
                            return (
                              <button
                                key={dow}
                                type="button"
                                onClick={() => toggleRecurrenceWeekday(dow)}
                                className={`px-2 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                                  active
                                    ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                                    : 'border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-secondary)]'
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Time Tracking */}
            <div className="grid grid-cols-[130px_1fr] items-center gap-2 py-2">
              <span className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <Clock className="w-3.5 h-3.5" />
                <span>{t.timeTracking}</span>
              </span>
              <div className="flex items-center gap-3 px-2">
                <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <span>{t.actualLabel}:</span>
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={task.actualMinutes}
                    onChange={(e) =>
                      updateTask(task.id, { actualMinutes: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-16 px-1.5 py-0.5 text-xs font-mono-num rounded bg-transparent hover:bg-[var(--bg-surface-hover)] focus:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] focus:outline-none"
                  />
                  <span>m</span>
                </label>
                <span className="text-[var(--text-muted)] opacity-40">/</span>
                <label className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                  <span>{t.estimatedLabel}:</span>
                  <input
                    type="number"
                    min={0}
                    step={5}
                    value={task.estimatedMinutes}
                    onChange={(e) =>
                      updateTask(task.id, { estimatedMinutes: Math.max(0, Number(e.target.value) || 0) })
                    }
                    className="w-16 px-1.5 py-0.5 text-xs font-mono-num rounded bg-transparent hover:bg-[var(--bg-surface-hover)] focus:bg-[var(--bg-surface-hover)] text-[var(--text-primary)] focus:outline-none"
                  />
                  <span>m</span>
                </label>
              </div>
            </div>

            {/* Tags Multi-Select */}
            <div className="grid grid-cols-[130px_1fr] items-start gap-2 py-2.5">
              <span className="flex items-center gap-2 text-xs text-[var(--text-muted)] pt-1">
                <TagIcon className="w-3.5 h-3.5" />
                <span>{t.tags}</span>
              </span>
              <div className="flex flex-wrap gap-1.5 px-1">
                {tags.map((tag) => {
                  const selected = task.tagIds.includes(tag.id);
                  const label = settings.language === 'fa' && tag.nameFa ? tag.nameFa : tag.name;
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTagOnTask(tag.id)}
                      aria-pressed={selected}
                      className={`px-2 py-0.5 text-[11px] font-medium rounded-md border transition-colors ${
                        selected
                          ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-pill)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      #{label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Markdown Description with Write / Preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {t.description}
              </span>
              <div className="flex items-center gap-0.5 p-0.5 bg-[var(--bg-sidebar)] border border-[var(--border-hairline)] rounded-lg">
                <button
                  type="button"
                  onClick={() => setDescTab('write')}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors ${
                    descTab === 'write'
                      ? 'bg-[var(--bg-surface-hover)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {t.write}
                </button>
                <button
                  type="button"
                  onClick={() => setDescTab('preview')}
                  className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors ${
                    descTab === 'preview'
                      ? 'bg-[var(--bg-surface-hover)] text-[var(--text-primary)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {t.preview}
                </button>
              </div>
            </div>
            {descTab === 'write' ? (
              <textarea
                rows={4}
                value={task.description}
                onChange={(e) => updateTask(task.id, { description: e.target.value })}
                placeholder="Supports **bold**, *italic*, `code`, - bullet lists, and [links](https://...)"
                className="w-full px-3 py-2.5 text-sm rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
              />
            ) : (
              <div className="min-h-[96px] px-3.5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-sidebar)]/70">
                {task.description.trim() ? (
                  <MarkdownPreview content={task.description} />
                ) : (
                  <span className="text-xs text-[var(--text-muted)]">—</span>
                )}
              </div>
            )}
          </div>

          {/* Checklist / Subtasks */}
          <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {t.subtasks}
              </span>
              {progress.total > 0 && (
                <span className="text-xs font-mono-num text-[var(--text-muted)]">
                  {progress.completed}/{progress.total} ({progress.percent}%)
                </span>
              )}
            </div>

            {progress.total > 0 && (
              <div className="h-1 w-full bg-[var(--bg-pill)] rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-200"
                  style={{ width: `${progress.percent}%`, backgroundColor: 'var(--accent)' }}
                />
              </div>
            )}

            <div className="space-y-1">
              {task.subtasks.map((st) => (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-2 group py-1.5 px-2 rounded-lg hover:bg-[var(--bg-surface-hover)] transition-colors"
                >
                  <div className="flex items-center gap-2.5 flex-1 min-w-0">
                    <AnimatedCheckbox
                      size="sm"
                      checked={st.completed}
                      onChange={() => toggleSubtask(task.id, st.id)}
                      ariaLabel={`${st.completed ? 'Uncheck' : 'Complete'} subtask "${st.title}"`}
                    />
                    <button
                      type="button"
                      onClick={() => toggleSubtask(task.id, st.id)}
                      className={`text-sm text-start truncate transition-all duration-200 cursor-pointer ${
                        st.completed
                          ? 'line-through text-[var(--text-muted)] opacity-65'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {st.title}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteSubtask(task.id, st.id)}
                    aria-label={`Delete subtask ${st.title}`}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 text-[var(--text-muted)] hover:text-[#E15B64] transition-opacity duration-150"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddSubtask} className="flex items-center gap-2">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder={t.addSubtaskPlaceholder}
                className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]"
              >
                {t.add}
              </button>
            </form>
          </div>

          {/* Dependencies: Blocked by / Blocking */}
          <div className="space-y-2.5 pt-2 border-t border-[var(--border-hairline)]">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
              <Lock className="w-3.5 h-3.5" />
              <span>{t.dependencies}</span>
            </span>

            <div className="space-y-1.5">
              <div className="text-[11px] text-[var(--text-muted)]">{t.blockedBy}</div>
              {task.blockedBy.map((blockerId) => {
                const blocker = tasks.find((x) => x.id === blockerId);
                if (!blocker) return null;
                return (
                  <div
                    key={blockerId}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedTaskId(blocker.id)}
                      className={`truncate text-start hover:underline ${
                        blocker.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {blocker.title}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateTask(task.id, {
                          blockedBy: task.blockedBy.filter((id) => id !== blockerId),
                        })
                      }
                      aria-label={`Remove blocker ${blocker.title}`}
                      className="text-[var(--text-muted)] hover:text-[#E15B64]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}

              <select
                value=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  updateTask(task.id, { blockedBy: [...task.blockedBy, e.target.value] });
                }}
                aria-label={t.addBlocker}
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-secondary)] focus:outline-none"
              >
                <option value="">{t.addBlocker}</option>
                {availableBlockers.map((candidate) => (
                  <option key={candidate.id} value={candidate.id}>
                    {candidate.title}
                  </option>
                ))}
              </select>
            </div>

            {blockingState.blockingTasks.length > 0 && (
              <div className="space-y-1 pt-1">
                <div className="text-[11px] text-[var(--text-muted)]">{t.blocking}</div>
                {blockingState.blockingTasks.map((dep) => (
                  <button
                    key={dep.id}
                    type="button"
                    onClick={() => setSelectedTaskId(dep.id)}
                    className="block w-full text-start text-xs text-[var(--accent-text)] hover:underline truncate"
                  >
                    → {dep.title}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Links */}
          <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
            <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
              <Link2 className="w-3.5 h-3.5" />
              <span>{t.links}</span>
            </span>
            {task.links.map((lnk) => (
              <div
                key={lnk.id}
                className="flex items-center justify-between gap-2 text-xs px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-sidebar)]"
              >
                <a
                  href={lnk.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-[var(--accent-text)] hover:underline truncate"
                >
                  <ExternalLink className="w-3 h-3 shrink-0" />
                  <span className="truncate">{lnk.label}</span>
                </a>
                <button
                  type="button"
                  onClick={() =>
                    updateTask(task.id, {
                      links: task.links.filter((l) => l.id !== lnk.id),
                    })
                  }
                  aria-label={`Remove link ${lnk.label}`}
                  className="text-[var(--text-muted)] hover:text-[#E15B64]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <form onSubmit={handleAddLink} className="grid grid-cols-5 gap-1.5">
              <input
                type="text"
                value={newLinkLabel}
                onChange={(e) => setNewLinkLabel(e.target.value)}
                placeholder={t.addLinkLabel}
                className="col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
              />
              <input
                type="text"
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
                placeholder={t.addLinkUrl}
                className="col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
              />
              <button
                type="submit"
                aria-label={t.add}
                className="px-2 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] flex items-center justify-center"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>

          {/* Notes */}
          <div className="space-y-1.5 pt-2 border-t border-[var(--border-hairline)]">
            <label
              htmlFor="detail-notes"
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]"
            >
              <StickyNote className="w-3.5 h-3.5" />
              <span>{t.notes}</span>
            </label>
            <textarea
              id="detail-notes"
              rows={3}
              value={task.notes}
              onChange={(e) => updateTask(task.id, { notes: e.target.value })}
              placeholder={t.notesPlaceholder}
              className="w-full px-3 py-2 text-sm rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
            />
          </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
