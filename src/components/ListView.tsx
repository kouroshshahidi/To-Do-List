import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  Clock,
  Copy,
  Plus,
  Repeat,
  Timer,
  Trash2,
} from 'lucide-react';
import type { Priority, Task } from '../types';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import {
  describeRecurrence,
  formatDualDate,
  getTodayIso,
} from '../utils/calendar';
import {
  getSubtaskProgress,
  getTaskBlockingState,
  groupTasks,
} from '../utils/taskFilters';
import { EASE_OUT, SPRING_SNAPPY } from '../utils/motion';
import { DualDatePicker } from './DualDatePicker';
import { AnimatedCheckbox, PriorityIndicator, SubtaskRing } from './TaskIndicators';

export function ListView({ visibleTasks }: { visibleTasks: Task[] }) {
  const {
    tasks: allTasks,
    projects,
    tags,
    groupBy,
    filters,
    settings,
    addTask,
    toggleTaskComplete,
    setSelectedTaskId,
    duplicateTask,
    deleteTask,
    openFocusMode,
  } = useAppStore();

  const t = getTranslations(settings.language);
  const todayIso = getTodayIso();

  const [quickTitle, setQuickTitle] = useState('');
  const [quickDueDate, setQuickDueDate] = useState<string | null>(todayIso);
  const [quickPriority, setQuickPriority] = useState<Priority>('P2');

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const tagMap = useMemo(() => new Map(tags.map((tg) => [tg.id, tg])), [tags]);

  const groups = useMemo(
    () =>
      groupTasks(
        visibleTasks,
        groupBy,
        projects,
        tags,
        settings.language,
        false,
        todayIso
      ),
    [visibleTasks, groupBy, projects, tags, settings.language, todayIso]
  );

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    addTask({
      title: quickTitle,
      dueDate: quickDueDate,
      priority: quickPriority,
      projectId: filters.projectId,
    });
    setQuickTitle('');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 lg:px-6 py-6 space-y-6">
      {/* Minimal Softly-Filled Quick-Add Bar */}
      <form
        onSubmit={handleQuickAdd}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] focus-within:border-[var(--border-strong)] transition-colors duration-150"
      >
        <div className="flex items-center gap-2.5 flex-1 min-w-0 px-2">
          <Plus className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder={t.quickAddPlaceholder}
            aria-label={t.quickAddPlaceholder}
            className="flex-1 text-sm bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none py-1"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex-1 sm:flex-none sm:w-52 min-w-0">
            <DualDatePicker
              value={quickDueDate}
              onChange={setQuickDueDate}
              defaultCalendar={settings.defaultCalendar}
              lang={settings.language}
              compact
            />
          </div>
          <select
            value={quickPriority}
            onChange={(e) => setQuickPriority(e.target.value as Priority)}
            aria-label={t.priority}
            className="px-2 py-1.5 text-xs font-medium font-mono-num rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-secondary)] focus:outline-none focus:border-[var(--accent-border)] transition-colors"
          >
            <option value="P1">P1</option>
            <option value="P2">P2</option>
            <option value="P3">P3</option>
            <option value="P4">P4</option>
          </select>
          <button
            type="submit"
            disabled={!quickTitle.trim()}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all duration-150 active:scale-[0.97] hover:opacity-90 disabled:opacity-40 disabled:active:scale-100 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            {t.add}
          </button>
        </div>
      </form>

      {/* Empty State */}
      {visibleTasks.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className="py-16 text-center rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)]/40"
        >
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            {t.noTasksTitle}
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">{t.noTasksDesc}</p>
        </motion.div>
      ) : (
        <div className="space-y-7">
          {groups.map((group) => (
            <section key={group.key} className="space-y-2.5">
              {/* Calm Group Header */}
              <div className="flex items-center gap-2 px-1">
                {group.color && (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: group.color }}
                    aria-hidden="true"
                  />
                )}
                <h2 className="flex items-center gap-1.5 text-xs font-medium">
                  {group.prefix ? (
                    <>
                      <span
                        className={
                          group.isOverdue
                            ? 'text-[#E15B64] dark:text-[#F87171]/90 font-semibold'
                            : 'text-[var(--text-primary)] font-semibold'
                        }
                      >
                        {group.prefix}
                      </span>
                      <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
                      <span className="font-mono-num text-[var(--text-muted)]" dir="ltr">
                        {group.dateLabel}
                      </span>
                    </>
                  ) : (
                    <span
                      className="text-[var(--text-primary)] font-semibold font-mono-num"
                      dir={groupBy === 'date' && group.key !== '__nodate__' && group.key !== '__completed__' ? 'ltr' : undefined}
                    >
                      {group.label}
                    </span>
                  )}
                </h2>
                <span className="px-1.5 py-0.5 text-[10px] font-mono-num rounded-full bg-[var(--bg-pill)] text-[var(--text-muted)]">
                  {group.tasks.length}
                </span>
              </div>

              {/* Clean Spaced Flat Task Rows */}
              <div className="flex flex-col">
                <AnimatePresence initial={false}>
                  {group.tasks.map((task) => {
                    const proj = task.projectId ? projectMap.get(task.projectId) : null;
                    const projName = proj
                      ? settings.language === 'fa' && proj.nameFa
                        ? proj.nameFa
                        : proj.name
                      : null;
                    const progress = getSubtaskProgress(task);
                    const blocking = getTaskBlockingState(task, allTasks);
                    const isOverdue = !task.completed && task.dueDate !== null && task.dueDate < todayIso;

                    // Remove redundant due date when grouped by Date unless overdue or inside Completed bucket
                    const showRowDueDate =
                      Boolean(task.dueDate) &&
                      (groupBy !== 'date' || isOverdue || group.key === '__completed__');

                    return (
                      <motion.div
                        key={task.id}
                        layout="position"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, height: 0, paddingBottom: 0, overflow: 'hidden' }}
                        transition={{ duration: 0.18, ease: EASE_OUT, layout: SPRING_SNAPPY }}
                        className="pb-2 last:pb-0"
                      >
                        <div className="group flex items-start gap-3 px-4 py-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-strong)] transition-all duration-150">
                          {/* Completion Checkbox */}
                          <AnimatedCheckbox
                            checked={task.completed}
                            onChange={() => toggleTaskComplete(task.id)}
                            ariaLabel={`${task.completed ? 'Uncheck' : 'Complete'} "${task.title}"`}
                            className="mt-0.5"
                          />

                          {/* Primary Task Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-3">
                              <button
                                type="button"
                                onClick={() => setSelectedTaskId(task.id)}
                                className={`text-[14px] font-medium text-start truncate hover:text-[var(--accent-text)] transition-all duration-200 focus-visible:outline-none focus-visible:underline cursor-pointer ${
                                  task.completed
                                    ? 'line-through text-[var(--text-muted)] opacity-65'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {task.title}
                              </button>

                              {/* Subtle Hover Row Actions */}
                              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openFocusMode(task.id)}
                                  aria-label={`Focus on "${task.title}"`}
                                  title={t.startFocus}
                                  className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--accent-text)] hover:bg-[var(--accent-soft)] transition-all duration-150 active:scale-[0.94]"
                                >
                                  <Timer className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => duplicateTask(task.id)}
                                  aria-label={`Duplicate "${task.title}"`}
                                  title={t.duplicate}
                                  className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-all duration-150 active:scale-[0.94]"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteTask(task.id)}
                                  aria-label={`Delete "${task.title}"`}
                                  title={t.delete}
                                  className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[#E15B64] hover:bg-[var(--bg-surface-subtle)] transition-all duration-150 active:scale-[0.94]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                        {/* Single Subtle Muted Sub-Line (Dot Priority · Project · Neutral Tag Pills · Recurrence · Reminder · Time · Blocked · Inline Ring) */}
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[11px] text-[var(--text-muted)]">
                          <PriorityIndicator priority={task.priority} />

                          {showRowDueDate && task.dueDate && (
                            <>
                              <span aria-hidden="true" className="opacity-40">·</span>
                              <span
                                dir="ltr"
                                className={`font-mono-num ${
                                  isOverdue ? 'text-[#E15B64] dark:text-[#F87171]/85 font-medium' : ''
                                }`}
                              >
                                {formatDualDate(task.dueDate, {
                                  style: 'compact',
                                  lang: settings.language,
                                })}
                              </span>
                            </>
                          )}

                          {projName && (
                            <>
                              <span aria-hidden="true" className="opacity-40">·</span>
                              <span className="text-[var(--text-secondary)]">{projName}</span>
                            </>
                          )}

                          {task.tagIds.length > 0 && (
                            <span className="inline-flex flex-wrap items-center gap-1.5">
                              {task.tagIds.map((tid) => {
                                const tg = tagMap.get(tid);
                                if (!tg) return null;
                                const label =
                                  settings.language === 'fa' && tg.nameFa ? tg.nameFa : tg.name;
                                return (
                                  <span
                                    key={tid}
                                    className="px-1.5 py-0.5 rounded-md bg-[var(--bg-pill)] border border-[var(--border-hairline)] text-[var(--text-secondary)] text-[10.5px] leading-none"
                                  >
                                    #{label}
                                  </span>
                                );
                              })}
                            </span>
                          )}

                          {task.recurrence && (
                            <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                              <Repeat className="w-3 h-3" />
                              <span>{describeRecurrence(task.recurrence, settings.language)}</span>
                            </span>
                          )}

                          {task.reminderAt && (
                            <span className="inline-flex items-center gap-1 font-mono-num">
                              <Bell className="w-3 h-3" />
                              <span>{task.reminderAt.split('T')[1]?.slice(0, 5)}</span>
                            </span>
                          )}

                          {(task.estimatedMinutes > 0 || task.actualMinutes > 0) && (
                            <span className="inline-flex items-center gap-1 font-mono-num">
                              <Clock className="w-3 h-3" />
                              <span>
                                {task.actualMinutes > 0
                                  ? `${task.actualMinutes}/${task.estimatedMinutes}m`
                                  : `${task.estimatedMinutes}m`}
                              </span>
                            </span>
                          )}

                          {blocking.isBlocked && (
                            <span className="inline-flex items-center gap-1 text-[#C88A2E] dark:text-[#FBBF24]/80 font-medium">
                              <AlertTriangle className="w-3 h-3" />
                              <span>
                                {t.blockedWarning} ({blocking.activeBlockers.length})
                              </span>
                            </span>
                          )}

                            {progress.total > 0 && (
                              <SubtaskRing completed={progress.completed} total={progress.total} />
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                  })}
                </AnimatePresence>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
