import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Info, Trash2, Undo2, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import { EASE_OUT, SPRING_SNAPPY } from '../utils/motion';

export function ToastContainer() {
  const { toasts, settings, dismissToast, undo } = useAppStore();
  const t = getTranslations(settings.language);

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-16 md:bottom-5 end-4 z-50 flex flex-col gap-2 pointer-events-none max-w-[340px] w-[calc(100%-2rem)]"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96, transition: { duration: 0.14, ease: EASE_OUT } }}
            transition={SPRING_SNAPPY}
            className="pointer-events-auto flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 backdrop-blur-md shadow-xl text-xs text-[var(--text-primary)]"
          >
            <div className="flex items-center gap-2 min-w-0">
              {toast.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[var(--accent-text)] shrink-0" />
              ) : toast.tone === 'danger' ? (
                <Trash2 className="w-4 h-4 text-[#E15B64] shrink-0" />
              ) : (
                <Info className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
              )}
              <span className="truncate font-medium">{toast.message}</span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {toast.canUndo && (
                <button
                  type="button"
                  onClick={() => {
                    undo();
                    dismissToast(toast.id);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-[var(--accent-text)] bg-[var(--accent-soft)] hover:opacity-90 active:scale-[0.97] transition-all cursor-pointer"
                >
                  <Undo2 className="w-3 h-3" />
                  <span>{t.undo}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label={t.dismiss}
                className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] active:scale-[0.95] transition-all cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
