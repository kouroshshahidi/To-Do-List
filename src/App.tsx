import React, { useEffect, useMemo } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  BarChart3,
  CalendarDays,
  Grid2x2,
  Kanban,
  ListTodo,
} from 'lucide-react';
import type { ViewMode } from './types';
import { useAppStore } from './store/useAppStore';
import { getTranslations } from './i18n/translations';
import { getTodayIso } from './utils/calendar';
import { filterTasks } from './utils/taskFilters';
import { viewVariants } from './utils/motion';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { FilterBar } from './components/FilterBar';
import { ListView } from './components/ListView';
import { KanbanView } from './components/KanbanView';
import { DualCalendarView } from './components/DualCalendarView';
import { EisenhowerMatrixView } from './components/EisenhowerMatrixView';
import { AnalyticsView } from './components/AnalyticsView';
import { TaskDetailDrawer } from './components/TaskDetailDrawer';
import { PomodoroFocusModal } from './components/PomodoroFocusModal';
import { CommandPalette } from './components/CommandPalette';
import { DataPortabilityModal } from './components/DataPortabilityModal';
import { ReminderBanner } from './components/ReminderBanner';
import { ToastContainer } from './components/ToastContainer';

export function App() {
  const {
    tasks,
    projects,
    filters,
    viewMode,
    settings,
    pomodoro,
    setViewMode,
    setCommandPaletteOpen,
    addTask,
    setSelectedTaskId,
    undo,
    redo,
    tickPomodoro,
  } = useAppStore();

  const t = getTranslations(settings.language);
  const todayIso = getTodayIso();

  // Sync HTML lang, RTL/LTR direction, Accent token, and Light/Dark/System theme
  useEffect(() => {
    const html = document.documentElement;
    html.lang = settings.language;
    html.dir = settings.language === 'fa' ? 'rtl' : 'ltr';
    html.dataset.accent = settings.accent;
    document.title =
      settings.language === 'fa'
        ? 'دوران — مدیریت کار و تقویم دوگانه'
        : 'Doran — Dual-Calendar Productivity';

    const applyTheme = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = settings.theme === 'dark' || (settings.theme === 'system' && prefersDark);
      html.classList.toggle('dark', isDark);
    };

    applyTheme();
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', applyTheme);
    return () => mq.removeEventListener('change', applyTheme);
  }, [settings.language, settings.theme, settings.accent]);

  // Pomodoro Timer 1s interval
  useEffect(() => {
    if (!pomodoro.isRunning) return;
    const id = window.setInterval(() => tickPomodoro(), 1000);
    return () => window.clearInterval(id);
  }, [pomodoro.isRunning, tickPomodoro]);

  // Global Keyboard Shortcuts: Cmd/Ctrl+K (Command Palette), Cmd/Ctrl+Z (Undo/Redo), N (New Task)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !isEditable) {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }

      if (!isEditable && !e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        const created = addTask({
          title: settings.language === 'fa' ? 'کار جدید' : 'New task',
          projectId: filters.projectId,
          dueDate: todayIso,
        });
        setSelectedTaskId(created.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    setCommandPaletteOpen,
    undo,
    redo,
    addTask,
    setSelectedTaskId,
    filters.projectId,
    settings.language,
    todayIso,
  ]);

  const visibleTasks = useMemo(
    () => filterTasks(tasks, filters, projects, todayIso),
    [tasks, filters, projects, todayIso]
  );

  const mobileNavItems: Array<{ id: ViewMode; label: string; icon: React.ReactNode }> = [
    { id: 'list', label: t.viewList, icon: <ListTodo className="w-4 h-4" /> },
    { id: 'kanban', label: t.viewKanban, icon: <Kanban className="w-4 h-4" /> },
    { id: 'calendar', label: t.viewCalendar, icon: <CalendarDays className="w-4 h-4" /> },
    { id: 'matrix', label: t.viewMatrix, icon: <Grid2x2 className="w-4 h-4" /> },
    { id: 'analytics', label: t.viewAnalytics, icon: <BarChart3 className="w-4 h-4" /> },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="h-screen w-screen overflow-hidden flex bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200">
        <Sidebar />

        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
          <TopBar visibleCount={visibleTasks.length} />
          {viewMode !== 'analytics' && <FilterBar />}

          <main className="flex-1 overflow-y-auto overflow-x-hidden pb-16 md:pb-6">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={viewMode}
                variants={viewVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="h-full"
              >
                {viewMode === 'list' && <ListView visibleTasks={visibleTasks} />}
                {viewMode === 'kanban' && <KanbanView visibleTasks={visibleTasks} />}
                {viewMode === 'calendar' && <DualCalendarView visibleTasks={visibleTasks} />}
                {viewMode === 'matrix' && <EisenhowerMatrixView visibleTasks={visibleTasks} />}
                {viewMode === 'analytics' && <AnalyticsView />}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Compact Mobile Bottom View Navigation */}
          <nav
            aria-label="Mobile view switcher"
            className="md:hidden fixed bottom-0 inset-x-0 z-20 h-13 bg-[var(--bg-sidebar)] border-t border-[var(--border-hairline)] grid grid-cols-5 transition-colors duration-200"
          >
            {mobileNavItems.map((item) => {
              const active = viewMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setViewMode(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-all active:scale-[0.95] ${
                    active
                      ? 'text-[var(--accent-text)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {item.icon}
                  <span className="truncate max-w-[64px]">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Modals, Drawers, Toasts & Live Notifications */}
        <TaskDetailDrawer />
        <PomodoroFocusModal />
        <CommandPalette />
        <DataPortabilityModal />
        <ReminderBanner />
        <ToastContainer />
      </div>
    </MotionConfig>
  );
}

export default App;
