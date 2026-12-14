import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus } from 'lucide-react';
import type { Task } from '../types';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import { formatDualDate, getTodayIso } from '../utils/calendar';
import {
  type EisenhowerQuadrant,
  getEisenhowerQuadrant,
  getSubtaskProgress,
} from '../utils/taskFilters';
import { EASE_OUT, SPRING_SNAPPY } from '../utils/motion';
import { AnimatedCheckbox, PriorityIndicator, SubtaskRing } from './TaskIndicators';

export function EisenhowerMatrixView({ visibleTasks }: { visibleTasks: Task[] }) {
  const {
    settings,
    filters,
    addTask,
    toggleTaskComplete,
    moveTaskToQuadrant,
    setSelectedTaskId,
  } = useAppStore();
  const t = getTranslations(settings.language);
  const todayIso = getTodayIso();

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverQuad, setDragOverQuad] = useState<EisenhowerQuadrant | null>(null);
  const [addingQuad, setAddingQuad] = useState<EisenhowerQuadrant | null>(null);
  const [newTitle, setNewTitle] = useState('');

  const quadrants: Array<{
    id: EisenhowerQuadrant;
    title: string;
    subtitle: string;
    isUrgent: boolean;
    isImportant: boolean;
    dotColor: string;
  }> = [
    {
      id: 'q1',
      title: t.q1Title,
      subtitle: t.q1Subtitle,
      isUrgent: true,
      isImportant: true,
      dotColor: '#E15B64',
    },
    {
      id: 'q2',
      title: t.q2Title,
      subtitle: t.q2Subtitle,
      isUrgent: false,
      isImportant: true,
      dotColor: '#10B981',
    },
    {
      id: 'q3',
      title: t.q3Title,
      subtitle: t.q3Subtitle,
      isUrgent: true,
      isImportant: false,
      dotColor: '#D99B38',
    },
    {
      id: 'q4',
      title: t.q4Title,
      subtitle: t.q4Subtitle,
      isUrgent: false,
      isImportant: false,
      dotColor: '#6B7280',
    },
  ];

  const handleQuickAdd = (
    e: React.FormEvent,
    q: (typeof quadrants)[number]
  ) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addTask({
      title: newTitle,
      isUrgent: q.isUrgent,
      isImportant: q.isImportant,
      priority:
        q.isUrgent && q.isImportant
          ? 'P1'
          : !q.isUrgent && q.isImportant
            ? 'P2'
            : q.isUrgent && !q.isImportant
              ? 'P3'
              : 'P4',
      dueDate: q.isUrgent ? todayIso : null,
      projectId: filters.projectId,
    });
    setNewTitle('');
    setAddingQuad(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-6 py-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {quadrants.map((q, idx) => {
          const qTasks = visibleTasks.filter(
            (tk) => !tk.completed && getEisenhowerQuadrant(tk, todayIso) === q.id
          );
          const isDropTarget = dragOverQuad === q.id;

          return (
            <motion.section
              key={q.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: idx * 0.035, ease: EASE_OUT }}
              aria-label={`${q.title} - ${q.subtitle}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverQuad(q.id);
              }}
              onDragLeave={() => setDragOverQuad((curr) => (curr === q.id ? null : curr))}
              onDrop={(e) => {
                e.preventDefault();
                if (draggedId) {
                  moveTaskToQuadrant(draggedId, q.isUrgent, q.isImportant);
                  setDraggedId(null);
                }
                setDragOverQuad(null);
              }}
              className={`rounded-xl border flex flex-col min-h-[300px] transition-all duration-150 ${
                isDropTarget
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] shadow-sm'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-sidebar)]'
              }`}
            >
              {/* Soft Tonal Quadrant Header with Subtle Dot Indicator */}
              <div className="flex items-center justify-between gap-2 px-4 py-3.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: q.dotColor }}
                      aria-hidden="true"
                    />
                    <h2 className="text-[13.5px] font-display font-semibold text-[var(--text-primary)]">
                      {q.title}
                    </h2>
                    <span className="text-[var(--text-muted)] text-xs" aria-hidden="true">·</span>
                    <span className="text-xs font-mono-num text-[var(--text-muted)]">
                      {qTasks.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5 ps-4">{q.subtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setAddingQuad(q.id);
                    setNewTitle('');
                  }}
                  aria-label={`Add task to ${q.title}`}
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-all duration-150 active:scale-[0.94] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Clean Compact Task Rows */}
              <div className="px-3 pb-3.5 flex-1">
                <AnimatePresence initial={false}>
                  {addingQuad === q.id && (
                    <motion.form
                      key={`quad-add-${q.id}`}
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.15, ease: EASE_OUT }}
                      onSubmit={(e) => handleQuickAdd(e, q)}
                      className="flex items-center gap-2 mb-2.5"
                    >
                      <input
                        type="text"
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder={t.taskTitlePlaceholder}
                        autoFocus
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-[var(--accent-border)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        className="px-2.5 py-1.5 text-xs font-semibold rounded-lg active:scale-[0.97] transition-transform cursor-pointer"
                        style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                      >
                        {t.add}
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>

                {qTasks.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-10 text-center">
                    {t.noTasksTitle}
                  </p>
                ) : (
                  <div className="flex flex-col">
                    <AnimatePresence initial={false}>
                      {qTasks.map((task) => {
                        const progress = getSubtaskProgress(task);
                        const isDragged = draggedId === task.id;
                        return (
                          <motion.div
                            key={task.id}
                            layout="position"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, height: 0, paddingBottom: 0, overflow: 'hidden' }}
                            transition={{ duration: 0.16, ease: EASE_OUT, layout: SPRING_SNAPPY }}
                            className="pb-2 last:pb-0"
                          >
                            <div
                              draggable
                              onDragStart={() => setDraggedId(task.id)}
                              onDragEnd={() => {
                                setDraggedId(null);
                                setDragOverQuad(null);
                              }}
                              className={`flex items-start gap-2.5 px-3 py-2.5 rounded-xl border bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-strong)] transition-all duration-150 cursor-grab active:cursor-grabbing ${
                                isDragged
                                  ? 'scale-[1.02] -translate-y-0.5 shadow-xl border-[var(--accent-border)] opacity-85'
                                  : 'border-[var(--border-hairline)]'
                              }`}
                            >
                              <AnimatedCheckbox
                                size="sm"
                                checked={task.completed}
                                onChange={() => toggleTaskComplete(task.id)}
                                ariaLabel={`Complete "${task.title}"`}
                                className="mt-0.5"
                              />
                              <div className="flex-1 min-w-0">
                                <button
                                  type="button"
                                  onClick={() => setSelectedTaskId(task.id)}
                                  className="text-[13px] font-medium text-start text-[var(--text-primary)] hover:text-[var(--accent-text)] block truncate w-full transition-colors cursor-pointer"
                                >
                                  {task.title}
                                </button>
                                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[var(--text-muted)]">
                                  <PriorityIndicator priority={task.priority} />
                                  {task.dueDate && (
                                    <>
                                      <span aria-hidden="true" className="opacity-40">·</span>
                                      <span className="font-mono-num" dir="ltr">
                                        {formatDualDate(task.dueDate, {
                                          style: 'compact',
                                          lang: settings.language,
                                        })}
                                      </span>
                                    </>
                                  )}
                                  {progress.total > 0 && (
                                    <>
                                      <span aria-hidden="true" className="opacity-40">·</span>
                                      <SubtaskRing completed={progress.completed} total={progress.total} />
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </motion.section>
          );
        })}
      </div>
    </div>
  );
}
