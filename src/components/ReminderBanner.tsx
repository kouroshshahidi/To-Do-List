import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, Clock, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import { formatDualDateTime } from '../utils/calendar';
import { SPRING_SNAPPY } from '../utils/motion';

export function ReminderBanner() {
  const { tasks, settings, snoozeReminder, dismissReminder, setSelectedTaskId } = useAppStore();
  const t = getTranslations(settings.language);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const notifiedIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const dueReminders = tasks.filter((task) => {
    if (task.completed || task.archived || task.reminderDismissed || !task.reminderAt) return false;
    const targetMs = new Date(task.reminderAt).getTime();
    if (Number.isNaN(targetMs)) return false;
    return targetMs <= nowMs && nowMs - targetMs <= 12 * 3600 * 1000;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    for (const task of dueReminders) {
      if (!notifiedIds.current.has(task.id)) {
        notifiedIds.current.add(task.id);
        new Notification(`Doran · ${task.title}`, {
          icon: '/icon-192.png',
          body: formatDualDateTime(task.reminderAt, {
            lang: settings.language,
          }),
        });
      }
    }
  }, [dueReminders, settings.language]);

  const current = dueReminders[0] ?? null;

  return (
    <AnimatePresence>
      {current && (
        <motion.div
          key={current.id}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: 14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.96 }}
          transition={SPRING_SNAPPY}
          className="fixed bottom-16 md:bottom-5 end-4 z-30 w-[calc(100%-2rem)] max-w-sm rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl p-3.5 space-y-2.5"
        >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <Bell className="w-4 h-4 text-[var(--accent-text)] mt-0.5 shrink-0" />
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-[var(--accent-text)]">
              {t.reminderDue}
            </div>
            <button
              type="button"
              onClick={() => setSelectedTaskId(current.id)}
              className="text-sm font-medium text-[var(--text-primary)] hover:underline text-start truncate block w-full"
            >
              {current.title}
            </button>
            <div className="text-[11px] font-mono-num text-[var(--text-muted)] mt-0.5" dir="ltr">
              {formatDualDateTime(current.reminderAt, {
                lang: settings.language,
              })}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => dismissReminder(current.id)}
          aria-label={t.dismiss}
          className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--border-hairline)]">
        <Clock className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
        <button
          type="button"
          onClick={() => snoozeReminder(current.id, 10)}
          className="px-2 py-1 text-[11px] font-medium rounded-md bg-[var(--bg-sidebar)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
        >
          {t.snooze10m}
        </button>
        <button
          type="button"
          onClick={() => snoozeReminder(current.id, 60)}
          className="px-2 py-1 text-[11px] font-medium rounded-md bg-[var(--bg-sidebar)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
        >
          {t.snooze1h}
        </button>
        <button
          type="button"
          onClick={() => snoozeReminder(current.id, 24 * 60)}
          className="px-2 py-1 text-[11px] font-medium rounded-md bg-[var(--bg-sidebar)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
        >
          {t.snoozeTomorrow}
        </button>
      </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
