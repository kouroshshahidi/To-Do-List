import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Trash2, Upload, X } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import {
  exportTasksToCsv,
  exportWorkspaceToJson,
  importTasksFromCsv,
  parseWorkspaceFromJson,
} from '../utils/exportImport';
import { backdropVariants, modalVariants } from '../utils/motion';

export function DataPortabilityModal() {
  const {
    tasks,
    projects,
    tags,
    columns,
    savedFilters,
    pomodoroSessions,
    dataModalOpen,
    settings,
    setDataModalOpen,
    importWorkspace,
    importTasksMerge,
    clearAllData,
    pushToast,
  } = useAppStore();

  const t = getTranslations(settings.language);
  const fileRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; message: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const json = exportWorkspaceToJson({
      tasks,
      projects,
      tags,
      columns,
      savedFilters,
      pomodoroSessions,
    });
    downloadFile(json, `doran-backup-${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
    pushToast({ message: t.toastBackupExported, tone: 'success' });
  };

  const handleExportCsv = () => {
    const csv = exportTasksToCsv(tasks);
    downloadFile(csv, `doran-tasks-${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
    pushToast({ message: t.toastBackupExported, tone: 'success' });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (file.name.toLowerCase().endsWith('.json')) {
        const snapshot = parseWorkspaceFromJson(text);
        importWorkspace(snapshot);
      } else {
        const importedTasks = importTasksFromCsv(text, columns[0]?.id ?? 'col-todo');
        importTasksMerge(importedTasks);
      }
      setFeedback({ type: 'ok', message: t.importSuccess });
    } catch {
      setFeedback({ type: 'err', message: t.importError });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <AnimatePresence>
      {dataModalOpen && (
        <motion.div
          key="data-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t.dataPortability}
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDataModalOpen(false);
          }}
        >
          <motion.div
            key="data-modal-panel"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl p-5 space-y-4"
          >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-display font-semibold text-[var(--text-primary)]">
            {t.dataPortability}
          </h2>
          <button
            type="button"
            onClick={() => setDataModalOpen(false)}
            aria-label={t.close}
            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          {t.dataPortabilityDesc}
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
          >
            <Download className="w-4 h-4 text-[var(--accent-text)]" />
            <span>{t.exportJson}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-medium rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-sidebar)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
          >
            <Download className="w-4 h-4 text-[var(--accent-text)]" />
            <span>{t.exportCsv}</span>
          </button>
        </div>

        <div>
          <input
            ref={fileRef}
            type="file"
            accept=".json,.csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 text-xs font-semibold rounded-xl transition-opacity hover:opacity-90"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            <Upload className="w-4 h-4" />
            <span>{t.importFile}</span>
          </button>
        </div>

        {feedback && (
          <div
            className={`text-xs px-3 py-2 rounded-lg border ${
              feedback.type === 'ok'
                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'border-[#E15B64]/40 bg-[#E15B64]/10 text-[#E15B64]'
            }`}
          >
            {feedback.message}
          </div>
        )}

        <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
          {confirmClear ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  clearAllData();
                  setConfirmClear(false);
                  setFeedback({ type: 'ok', message: t.clearAllDataSuccess });
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#E15B64]/40 bg-[#E15B64]/12 text-[#E15B64] hover:bg-[#E15B64]/20 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.clearAllDataConfirm}</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2 py-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
              >
                {t.cancel}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[#E15B64] transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.clearAllData}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setConfirmClear(false);
              setDataModalOpen(false);
            }}
            className="px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] rounded-lg transition-colors"
          >
            {t.close}
          </button>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
