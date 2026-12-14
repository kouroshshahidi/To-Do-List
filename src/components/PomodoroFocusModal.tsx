import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import { formatDualDate } from '../utils/calendar';
import { MarkdownPreview } from '../utils/markdown';
import { EASE_OUT, SPRING_SNAPPY } from '../utils/motion';
import { AnimatedCheckbox } from './TaskIndicators';

export function PomodoroFocusModal() {
  const {
    tasks,
    pomodoro,
    settings,
    closeFocusMode,
    attachPomodoroTask,
    setPomodoroPhase,
    togglePomodoroRunning,
    resetPomodoro,
    completePomodoroSession,
    toggleSubtask,
    toggleTaskComplete,
  } = useAppStore();

  const t = getTranslations(settings.language);

  useEffect(() => {
    if (!pomodoro.focusModeOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeFocusMode();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pomodoro.focusModeOpen, closeFocusMode]);

  const activeTask = tasks.find((tk) => tk.id === pomodoro.attachedTaskId) ?? null;
  const selectableTasks = tasks.filter((tk) => !tk.archived && !tk.completed);

  const mins = Math.floor(pomodoro.remainingSeconds / 60);
  const secs = pomodoro.remainingSeconds % 60;
  const formattedTimer = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const totalPhaseSec =
    (pomodoro.phase === 'work'
      ? settings.pomodoroWorkMin
      : pomodoro.phase === 'shortBreak'
        ? settings.pomodoroShortBreakMin
        : settings.pomodoroLongBreakMin) * 60;
  const pct = Math.min(100, Math.max(0, Math.round(((totalPhaseSec - pomodoro.remainingSeconds) / totalPhaseSec) * 100)));

  return (
    <AnimatePresence>
      {pomodoro.focusModeOpen && (
        <motion.div
          key="focus-mode-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={t.focusMode}
          initial={{ opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.985 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className="fixed inset-0 z-50 bg-[var(--bg-canvas)] flex flex-col"
        >
          {/* Minimal Distraction-Free Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)]">
            <span className="text-sm font-display font-semibold text-[var(--text-primary)]">
              {t.focusMode}
            </span>
            <button
              type="button"
              onClick={closeFocusMode}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-all duration-150 active:scale-[0.97] cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>{t.exitFocus}</span>
            </button>
          </div>

          {/* Centered Focus Workspace */}
          <div className="flex-1 overflow-y-auto flex items-center justify-center p-6">
            <div className="w-full max-w-2xl space-y-8">
              {/* Phase Switcher with Gliding Pill */}
              <div className="flex justify-center">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)]">
                  {(
                    [
                      ['work', t.workSession],
                      ['shortBreak', t.shortBreak],
                      ['longBreak', t.longBreak],
                    ] as const
                  ).map(([phaseId, label]) => {
                    const active = pomodoro.phase === phaseId;
                    return (
                      <button
                        key={phaseId}
                        type="button"
                        onClick={() => setPomodoroPhase(phaseId)}
                        className={`relative px-4 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap active:scale-[0.97] cursor-pointer ${
                          active
                            ? 'text-[var(--accent-text)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="pomodoroPhasePill"
                            transition={SPRING_SNAPPY}
                            className="absolute inset-0 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)]"
                            aria-hidden="true"
                          />
                        )}
                        <span className="relative z-10">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Large Crisp Tabular Timer */}
              <div className="text-center space-y-5">
                <div
                  className="text-7xl sm:text-8xl font-mono-num font-semibold tracking-tight text-[var(--text-primary)]"
                  dir="ltr"
                >
                  {formattedTimer}
                </div>
                <div className="max-w-md mx-auto h-1 bg-[var(--bg-pill)] rounded-full overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }}
                  />
                </div>

                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={togglePomodoroRunning}
                    className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-xl transition-all duration-150 hover:opacity-90 active:scale-[0.97] cursor-pointer"
                    style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
                  >
                    {pomodoro.isRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                    <span>{pomodoro.isRunning ? t.pause : t.start}</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetPomodoro}
                    aria-label={t.reset}
                    className="p-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-all duration-150 active:scale-[0.95] cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={completePomodoroSession}
                    className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-all duration-150 active:scale-[0.97] cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[var(--accent-text)]" />
                    <span>{t.completeSession}</span>
                  </button>
                </div>
              </div>

          {/* Attached Task Selector & Details */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="focus-task-select"
                className="text-xs font-medium text-[var(--text-muted)]"
              >
                {t.attachTask}
              </label>
              <select
                id="focus-task-select"
                value={pomodoro.attachedTaskId ?? ''}
                onChange={(e) => attachPomodoroTask(e.target.value || null)}
                className="max-w-xs px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-border)]"
              >
                <option value="">{t.noTaskAttached}</option>
                {selectableTasks.map((tk) => (
                  <option key={tk.id} value={tk.id}>
                    {tk.title}
                  </option>
                ))}
              </select>
            </div>

            {activeTask && (
              <div className="space-y-3 pt-3 border-t border-[var(--border-hairline)]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-display font-semibold text-[var(--text-primary)]">
                      {activeTask.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] font-mono-num">
                      {activeTask.dueDate && (
                        <span dir="ltr">
                          {formatDualDate(activeTask.dueDate, {
                            style: 'compact',
                            lang: settings.language,
                          })}
                        </span>
                      )}
                      <span>·</span>
                      <span>
                        {activeTask.actualMinutes}m / {activeTask.estimatedMinutes}m
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleTaskComplete(activeTask.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border flex items-center gap-1.5 transition-colors ${
                      activeTask.completed
                        ? 'border-transparent'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-sidebar)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                    style={
                      activeTask.completed
                        ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
                        : undefined
                    }
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{t.completed}</span>
                  </button>
                </div>

                {activeTask.description && (
                  <div className="pt-1">
                    <MarkdownPreview content={activeTask.description} />
                  </div>
                )}

                {activeTask.subtasks.length > 0 && (
                  <div className="space-y-1.5 pt-2.5 border-t border-[var(--border-hairline)]">
                    {activeTask.subtasks.map((st) => (
                      <div key={st.id} className="flex items-center gap-2.5 text-sm">
                        <AnimatedCheckbox
                          size="sm"
                          checked={st.completed}
                          onChange={() => toggleSubtask(activeTask.id, st.id)}
                          ariaLabel={`${st.completed ? 'Uncheck' : 'Complete'} subtask "${st.title}"`}
                        />
                        <button
                          type="button"
                          onClick={() => toggleSubtask(activeTask.id, st.id)}
                          className={`text-start transition-all duration-200 cursor-pointer ${
                            st.completed
                              ? 'line-through text-[var(--text-muted)] opacity-65'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {st.title}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
