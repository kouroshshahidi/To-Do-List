import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BarChart3,
  CalendarDays,
  Database,
  Globe,
  Grid2x2,
  Kanban,
  ListTodo,
  Moon,
  Plus,
  Redo2,
  Search,
  Timer,
  Undo2,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import { formatDualDate, getTodayIso } from '../utils/calendar';
import { backdropVariants, modalVariants } from '../utils/motion';

export function CommandPalette() {
  const {
    tasks,
    commandPaletteOpen,
    settings,
    setCommandPaletteOpen,
    setViewMode,
    setSelectedTaskId,
    addTask,
    setLanguage,
    setTheme,
    undo,
    redo,
    openFocusMode,
    setDataModalOpen,
  } = useAppStore();

  const t = getTranslations(settings.language);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!commandPaletteOpen) {
      setQuery('');
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCommandPaletteOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  const trimmed = query.trim();
  const isQuickAdd = trimmed.startsWith('+ ');
  const quickAddTitle = isQuickAdd ? trimmed.slice(2).trim() : '';

  const matchingTasks = useMemo(() => {
    if (!trimmed || isQuickAdd) return tasks.filter((tk) => !tk.archived).slice(0, 5);
    const q = trimmed.toLowerCase();
    return tasks
      .filter((tk) => !tk.archived && tk.title.toLowerCase().includes(q))
      .slice(0, 6);
  }, [tasks, trimmed, isQuickAdd]);

  const actions = useMemo(
    () => [
      {
        id: 'list',
        label: t.viewList,
        icon: <ListTodo className="w-4 h-4" />,
        run: () => setViewMode('list'),
      },
      {
        id: 'kanban',
        label: t.viewKanban,
        icon: <Kanban className="w-4 h-4" />,
        run: () => setViewMode('kanban'),
      },
      {
        id: 'calendar',
        label: t.viewCalendar,
        icon: <CalendarDays className="w-4 h-4" />,
        run: () => setViewMode('calendar'),
      },
      {
        id: 'matrix',
        label: t.viewMatrix,
        icon: <Grid2x2 className="w-4 h-4" />,
        run: () => setViewMode('matrix'),
      },
      {
        id: 'analytics',
        label: t.viewAnalytics,
        icon: <BarChart3 className="w-4 h-4" />,
        run: () => setViewMode('analytics'),
      },
      {
        id: 'focus',
        label: t.focusMode,
        icon: <Timer className="w-4 h-4" />,
        run: () => openFocusMode(null),
      },
      {
        id: 'lang',
        label: `${t.languageToggle} (${settings.language === 'en' ? 'RTL' : 'LTR'})`,
        icon: <Globe className="w-4 h-4" />,
        run: () => setLanguage(settings.language === 'en' ? 'fa' : 'en'),
      },
      {
        id: 'theme',
        label: settings.theme === 'dark' ? t.themeLight : t.themeDark,
        icon: <Moon className="w-4 h-4" />,
        run: () => setTheme(settings.theme === 'dark' ? 'light' : 'dark'),
      },
      {
        id: 'undo',
        label: t.undo,
        icon: <Undo2 className="w-4 h-4" />,
        run: () => undo(),
      },
      {
        id: 'redo',
        label: t.redo,
        icon: <Redo2 className="w-4 h-4" />,
        run: () => redo(),
      },
      {
        id: 'data',
        label: t.exportImport,
        icon: <Database className="w-4 h-4" />,
        run: () => setDataModalOpen(true),
      },
    ],
    [
      t,
      settings.language,
      settings.theme,
      setViewMode,
      openFocusMode,
      setLanguage,
      setTheme,
      undo,
      redo,
      setDataModalOpen,
    ]
  );

  const filteredActions = useMemo(() => {
    if (!trimmed || isQuickAdd) return actions;
    const q = trimmed.toLowerCase();
    return actions.filter((a) => a.label.toLowerCase().includes(q));
  }, [actions, trimmed, isQuickAdd]);

  const handleQuickAdd = () => {
    const title = quickAddTitle || trimmed;
    if (!title) return;
    const created = addTask({ title, dueDate: getTodayIso() });
    setCommandPaletteOpen(false);
    setSelectedTaskId(created.id);
  };

  return (
    <AnimatePresence>
      {commandPaletteOpen && (
        <motion.div
          key="command-palette-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t.commandPalette}
          variants={backdropVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/60 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCommandPaletteOpen(false);
          }}
        >
          <motion.div
            key="command-palette-modal"
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="w-full max-w-xl rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden"
          >
        {/* Search Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (isQuickAdd && quickAddTitle) {
              handleQuickAdd();
            } else if (matchingTasks.length > 0 && trimmed) {
              setSelectedTaskId(matchingTasks[0].id);
              setCommandPaletteOpen(false);
            } else if (filteredActions.length > 0) {
              filteredActions[0].run();
              setCommandPaletteOpen(false);
            }
          }}
          className="flex items-center gap-2.5 px-4 py-3.5 border-b border-[var(--border-hairline)]"
        >
          <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.cmdPlaceholder}
            autoFocus
            className="flex-1 text-sm bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setCommandPaletteOpen(false)}
            aria-label={t.close}
            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </form>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {trimmed && (
            <button
              type="button"
              onClick={handleQuickAdd}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium bg-[var(--accent-soft)] text-[var(--accent-text)] hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {t.cmdQuickAdd}: “{quickAddTitle || trimmed}”
              </span>
            </button>
          )}

          {matchingTasks.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                {t.cmdMatchingTasks}
              </div>
              <div className="space-y-0.5">
                {matchingTasks.map((tk) => (
                  <button
                    key={tk.id}
                    type="button"
                    onClick={() => {
                      setSelectedTaskId(tk.id);
                      setCommandPaletteOpen(false);
                    }}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
                  >
                    <span className="truncate">{tk.title}</span>
                    {tk.dueDate && (
                      <span className="text-[11px] font-mono-num text-[var(--text-muted)] shrink-0" dir="ltr">
                        {formatDualDate(tk.dueDate, {
                          style: 'compact',
                          lang: settings.language,
                        })}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {filteredActions.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-medium text-[var(--text-muted)]">
                {t.cmdNavigation}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {filteredActions.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => {
                      act.run();
                      setCommandPaletteOpen(false);
                    }}
                    className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors text-start"
                  >
                    <span className="text-[var(--text-muted)]">{act.icon}</span>
                    <span>{act.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
