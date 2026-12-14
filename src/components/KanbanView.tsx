import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Bell,
  Check,
  Clock,
  Edit2,
  MoreHorizontal,
  Plus,
  Trash2,
} from 'lucide-react';
import type { Task } from '../types';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import { formatDualDate, getTodayIso } from '../utils/calendar';
import { getSubtaskProgress, getTaskBlockingState } from '../utils/taskFilters';
import { EASE_OUT, popoverVariants, SPRING_SNAPPY } from '../utils/motion';
import { AnimatedCheckbox, PriorityIndicator, SubtaskRing } from './TaskIndicators';

export function KanbanView({ visibleTasks }: { visibleTasks: Task[] }) {
  const {
    tasks: allTasks,
    columns,
    projects,
    tags,
    filters,
    settings,
    moveTaskToColumn,
    addTask,
    addColumn,
    renameColumn,
    deleteColumn,
    toggleTaskComplete,
    setSelectedTaskId,
  } = useAppStore();

  const t = getTranslations(settings.language);
  const todayIso = getTodayIso();

  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverColId, setDragOverColId] = useState<string | null>(null);
  const [addingCol, setAddingCol] = useState(false);
  const [newColTitle, setNewColTitle] = useState('');
  const [editingColId, setEditingColId] = useState<string | null>(null);
  const [editColTitle, setEditColTitle] = useState('');
  const [quickAddColId, setQuickAddColId] = useState<string | null>(null);
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [openMenuTaskId, setOpenMenuTaskId] = useState<string | null>(null);

  useEffect(() => {
    if (!openMenuTaskId) return;
    const close = () => setOpenMenuTaskId(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [openMenuTaskId]);

  const handleDrop = (colId: string) => {
    if (draggedTaskId) {
      moveTaskToColumn(draggedTaskId, colId);
    }
    setDraggedTaskId(null);
    setDragOverColId(null);
  };

  const handleAddColumn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColTitle.trim()) return;
    addColumn(newColTitle, '#6B7280');
    setNewColTitle('');
    setAddingCol(false);
  };

  const handleQuickAddInColumn = (e: React.FormEvent, colId: string) => {
    e.preventDefault();
    if (!quickTaskTitle.trim()) return;
    addTask({
      title: quickTaskTitle,
      statusColumnId: colId,
      projectId: filters.projectId,
      dueDate: todayIso,
    });
    setQuickTaskTitle('');
    setQuickAddColId(null);
  };

  return (
    <div className="h-full overflow-x-auto px-4 lg:px-6 py-5">
      <div className="flex items-start gap-4 min-w-max pb-4">
        {columns.map((col) => {
          const colTasks = visibleTasks.filter((tk) => tk.statusColumnId === col.id);
          const colLabel = settings.language === 'fa' && col.titleFa ? col.titleFa : col.title;
          const isDropTarget = dragOverColId === col.id;

          return (
            <section
              key={col.id}
              aria-label={colLabel}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverColId(col.id);
              }}
              onDragLeave={() => setDragOverColId((c) => (c === col.id ? null : c))}
              onDrop={(e) => {
                e.preventDefault();
                handleDrop(col.id);
              }}
              className={`w-[272px] shrink-0 flex flex-col rounded-xl border transition-all duration-150 ${
                isDropTarget
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] shadow-sm'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-sidebar)]'
              }`}
            >
              {/* Subtle Tonal Column Header */}
              <div className="flex items-center justify-between gap-2 px-3.5 py-3">
                {editingColId === col.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      renameColumn(col.id, editColTitle);
                      setEditingColId(null);
                    }}
                    className="flex items-center gap-1 flex-1"
                  >
                    <input
                      type="text"
                      value={editColTitle}
                      onChange={(e) => setEditColTitle(e.target.value)}
                      autoFocus
                      onBlur={() => setEditingColId(null)}
                      className="w-full px-2 py-0.5 text-xs font-semibold rounded border border-[var(--accent-border)] bg-[var(--bg-input)] text-[var(--text-primary)] focus:outline-none"
                    />
                  </form>
                ) : (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h2 className="text-[13px] font-semibold text-[var(--text-primary)] truncate">
                      {colLabel}
                    </h2>
                    <span className="text-[var(--text-muted)] text-xs" aria-hidden="true">·</span>
                    <span className="text-xs font-mono-num text-[var(--text-muted)]">
                      {colTasks.length}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setQuickAddColId(col.id);
                      setQuickTaskTitle('');
                    }}
                    aria-label={`Add task to ${colLabel}`}
                    className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingColId(col.id);
                      setEditColTitle(colLabel);
                    }}
                    aria-label={`Rename column ${colLabel}`}
                    className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                  {columns.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteColumn(col.id)}
                      aria-label={`${t.deleteColumn} ${colLabel}`}
                      className="p-1 rounded-md text-[var(--text-muted)] hover:text-[#E15B64] hover:bg-[var(--bg-surface-hover)] transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Column Cards */}
              <div className="px-2.5 pb-3 space-y-2.5 min-h-[240px]">
                <AnimatePresence initial={false}>
                  {quickAddColId === col.id && (
                    <motion.form
                      key={`quick-add-${col.id}`}
                      initial={{ opacity: 0, y: -6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.98 }}
                      transition={{ duration: 0.16, ease: EASE_OUT }}
                      onSubmit={(e) => handleQuickAddInColumn(e, col.id)}
                      className="p-3 rounded-xl border border-[var(--accent-border)] bg-[var(--bg-surface)] space-y-2.5"
                    >
                      <input
                        type="text"
                        value={quickTaskTitle}
                        onChange={(e) => setQuickTaskTitle(e.target.value)}
                        placeholder={t.taskTitlePlaceholder}
                        autoFocus
                        className="w-full text-xs bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                      />
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setQuickAddColId(null)}
                          className="px-2 py-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] active:scale-[0.97] transition-all cursor-pointer"
                        >
                          {t.cancel}
                        </button>
                        <button
                          type="submit"
                          className="px-2.5 py-1 text-[11px] font-semibold rounded-md active:scale-[0.97] transition-transform cursor-pointer"
                          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                        >
                          {t.add}
                        </button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                <AnimatePresence initial={false}>
                  {colTasks.map((task) => {
                    const proj = task.projectId
                      ? projects.find((p) => p.id === task.projectId)
                      : null;
                    const projLabel = proj
                      ? settings.language === 'fa' && proj.nameFa
                        ? proj.nameFa
                        : proj.name
                      : null;
                    const progress = getSubtaskProgress(task);
                    const blocking = getTaskBlockingState(task, allTasks);
                    const isOverdue = !task.completed && task.dueDate !== null && task.dueDate < todayIso;
                    const menuOpen = openMenuTaskId === task.id;
                    const isDragged = draggedTaskId === task.id;

                    return (
                      <motion.div
                        key={task.id}
                        layout="position"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.16, ease: EASE_OUT, layout: SPRING_SNAPPY }}
                      >
                        <article
                          draggable
                          onDragStart={() => setDraggedTaskId(task.id)}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDragOverColId(null);
                          }}
                          className={`group relative p-3.5 rounded-xl border bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-strong)] transition-all duration-150 space-y-2.5 cursor-grab active:cursor-grabbing ${
                            isDragged
                              ? 'scale-[1.02] -translate-y-0.5 shadow-xl border-[var(--accent-border)] opacity-85'
                              : 'border-[var(--border-hairline)]'
                          }`}
                        >
                          {/* Top Row: Checkbox + Title + Subtle Hover Move Menu */}
                          <div className="flex items-start gap-2.5">
                            <AnimatedCheckbox
                              size="sm"
                              checked={task.completed}
                              onChange={() => toggleTaskComplete(task.id)}
                              ariaLabel={`Toggle "${task.title}"`}
                              className="mt-0.5"
                            />
                            <button
                              type="button"
                              onClick={() => setSelectedTaskId(task.id)}
                              className={`flex-1 text-start text-[13px] font-medium leading-snug hover:text-[var(--accent-text)] transition-all duration-200 cursor-pointer ${
                                task.completed
                                  ? 'line-through text-[var(--text-muted)] opacity-65'
                                  : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {task.title}
                            </button>

                            {/* Hover-only subtle "..." Move Menu (replaces permanent status dropdown) */}
                            <div className="relative shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenMenuTaskId(menuOpen ? null : task.id);
                                }}
                                aria-label={`${t.moveTo} (${task.title})`}
                                className={`p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] transition-opacity duration-150 cursor-pointer ${
                                  menuOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
                                }`}
                              >
                                <MoreHorizontal className="w-3.5 h-3.5" />
                              </button>

                              <AnimatePresence>
                                {menuOpen && (
                                  <motion.div
                                    onClick={(e) => e.stopPropagation()}
                                    variants={popoverVariants}
                                    initial="hidden"
                                    animate="visible"
                                    exit="exit"
                                    className="absolute end-0 top-6 z-30 w-40 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-xl p-1 space-y-0.5 origin-top-right"
                                  >
                                    <div className="px-2 py-1 text-[10px] font-medium text-[var(--text-muted)]">
                                      {t.moveTo}
                                    </div>
                                    {columns.map((targetCol) => {
                                      const isCurrent = targetCol.id === task.statusColumnId;
                                      const label =
                                        settings.language === 'fa' && targetCol.titleFa
                                          ? targetCol.titleFa
                                          : targetCol.title;
                                      return (
                                        <button
                                          key={targetCol.id}
                                          type="button"
                                          onClick={() => {
                                            moveTaskToColumn(task.id, targetCol.id);
                                            setOpenMenuTaskId(null);
                                          }}
                                          className={`w-full flex items-center justify-between px-2 py-1 text-xs rounded-md text-start transition-colors cursor-pointer ${
                                            isCurrent
                                              ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-medium'
                                              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]'
                                          }`}
                                        >
                                          <span className="truncate">{label}</span>
                                          {isCurrent && <Check className="w-3 h-3 shrink-0" />}
                                        </button>
                                      );
                                    })}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </div>

                      {/* Scannable Priority + Dual-Date Line */}
                      <div className="ps-6.5 space-y-2">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--text-muted)]">
                          <PriorityIndicator priority={task.priority} />
                          {task.dueDate && (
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
                          {projLabel && (
                            <>
                              <span aria-hidden="true" className="opacity-40">·</span>
                              <span className="truncate text-[var(--text-secondary)]">{projLabel}</span>
                            </>
                          )}
                        </div>

                        {/* Subtle Neutral Tag Pills */}
                        {task.tagIds.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {task.tagIds.slice(0, 3).map((tid) => {
                              const tg = tags.find((x) => x.id === tid);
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
                          </div>
                        )}

                        {/* Compact Inline Footer: Subtask Ring + Time / Reminder / Blocked */}
                        {(progress.total > 0 ||
                          task.actualMinutes > 0 ||
                          task.reminderAt ||
                          blocking.isBlocked) && (
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
                            {progress.total > 0 && (
                              <SubtaskRing completed={progress.completed} total={progress.total} />
                            )}
                            {task.actualMinutes > 0 && (
                              <span className="inline-flex items-center gap-1 font-mono-num">
                                <Clock className="w-3 h-3" />
                                <span>
                                  {task.actualMinutes}/{task.estimatedMinutes}m
                                </span>
                              </span>
                            )}
                            {task.reminderAt && (
                              <span className="inline-flex items-center gap-1 font-mono-num">
                                <Bell className="w-3 h-3" />
                                <span>{task.reminderAt.split('T')[1]?.slice(0, 5)}</span>
                              </span>
                            )}
                            {blocking.isBlocked && (
                              <span className="inline-flex items-center gap-1 text-[#C88A2E] dark:text-[#FBBF24]/80">
                                <AlertTriangle className="w-3 h-3" />
                                <span>{t.blockedWarning}</span>
                              </span>
                            )}
                          </div>
                        )}
                          </div>
                        </article>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            </section>
          );
        })}

        {/* Add New Custom Column */}
        <div className="w-[260px] shrink-0">
          {!addingCol ? (
            <button
              type="button"
              onClick={() => setAddingCol(true)}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl border border-dashed border-[var(--border-strong)] text-xs font-medium text-[var(--text-muted)] hover:border-[var(--accent-border)] hover:text-[var(--accent-text)] transition-all duration-150 active:scale-[0.98] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.addColumn}</span>
            </button>
          ) : (
            <form
              onSubmit={handleAddColumn}
              className="p-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2.5"
            >
              <input
                type="text"
                value={newColTitle}
                onChange={(e) => setNewColTitle(e.target.value)}
                placeholder={t.columnTitlePlaceholder}
                autoFocus
                className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
              />
              <div className="flex justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => setAddingCol(false)}
                  className="px-2.5 py-1 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 text-xs font-semibold rounded-lg"
                  style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                >
                  {t.add}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
