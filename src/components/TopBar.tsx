import React from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  CalendarDays,
  Command,
  Grid2x2,
  Kanban,
  ListTodo,
  Menu,
  PanelLeftOpen,
  Plus,
  Redo2,
  Timer,
  Undo2,
} from 'lucide-react';
import type { ViewMode } from '../types';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import { getTodayIso } from '../utils/calendar';
import { SPRING_SNAPPY } from '../utils/motion';

export function TopBar({ visibleCount }: { visibleCount: number }) {
  const {
    viewMode,
    setViewMode,
    filters,
    projects,
    settings,
    past,
    future,
    pomodoro,
    undo,
    redo,
    addTask,
    setSelectedTaskId,
    setCommandPaletteOpen,
    setMobileSidebarOpen,
    toggleSidebarCollapsed,
    openFocusMode,
  } = useAppStore();

  const t = getTranslations(settings.language);

  const activeProject = filters.projectId
    ? projects.find((p) => p.id === filters.projectId)
    : null;

  const smartListTitle = () => {
    if (activeProject) {
      return settings.language === 'fa' && activeProject.nameFa
        ? activeProject.nameFa
        : activeProject.name;
    }
    const map: Record<string, string> = {
      all: t.allTasks,
      inbox: t.inbox,
      today: t.today,
      tomorrow: t.tomorrow,
      upcoming: t.upcoming,
      overdue: t.overdue,
      nodate: t.nodate,
      completed: t.completed,
      archived: t.archived,
    };
    return map[filters.smartList ?? 'all'] ?? t.allTasks;
  };

  const navItems: Array<{ id: ViewMode; label: string; icon: React.ReactNode }> = [
    { id: 'list', label: t.viewList, icon: <ListTodo className="w-3.5 h-3.5" /> },
    { id: 'kanban', label: t.viewKanban, icon: <Kanban className="w-3.5 h-3.5" /> },
    { id: 'calendar', label: t.viewCalendar, icon: <CalendarDays className="w-3.5 h-3.5" /> },
    { id: 'matrix', label: t.viewMatrix, icon: <Grid2x2 className="w-3.5 h-3.5" /> },
    { id: 'analytics', label: t.viewAnalytics, icon: <BarChart3 className="w-3.5 h-3.5" /> },
  ];

  const handleNewTask = () => {
    const created = addTask({
      title: settings.language === 'fa' ? 'کار جدید' : 'New task',
      projectId: filters.projectId,
      dueDate: getTodayIso(),
    });
    setSelectedTaskId(created.id);
  };

  const mins = Math.floor(pomodoro.remainingSeconds / 60);
  const secs = pomodoro.remainingSeconds % 60;
  const timerStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <header className="sticky top-0 z-20 bg-[var(--bg-canvas)]/95 backdrop-blur-xs border-b border-[var(--border-hairline)] px-4 lg:px-6 h-14 flex items-center justify-between gap-4 transition-colors duration-200">
      {/* Zone 1: Menu / Expand Sidebar + Page Title + Subtle Count Pill */}
      <div className="flex items-center gap-2.5 min-w-0 shrink-0">
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          aria-label="Open navigation menu"
          className="lg:hidden p-1.5 -ms-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] active:scale-[0.95] transition-all"
        >
          <Menu className="w-5 h-5" />
        </button>

        {settings.sidebarCollapsed && (
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            aria-label={t.expandSidebar}
            title={t.expandSidebar}
            className="hidden lg:flex p-1.5 -ms-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] active:scale-[0.95] transition-all cursor-pointer"
          >
            <PanelLeftOpen className="w-4 h-4 rtl:rotate-180" />
          </button>
        )}

        <h1 className="font-display font-semibold text-[15px] text-[var(--text-primary)] truncate max-w-[150px] sm:max-w-[200px]">
          {smartListTitle()}
        </h1>
        <span className="px-2 py-0.5 text-[11px] font-medium font-mono-num rounded-full bg-[var(--bg-pill)] text-[var(--text-muted)] shrink-0">
          {visibleCount}
        </span>
      </div>

      {/* Zone 2: Centered Segmented View Switcher Capsule with Gliding Active Pill */}
      <nav
        aria-label="Workspace views"
        className="hidden md:flex items-center gap-0.5 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] transition-colors duration-200"
      >
        {navItems.map((item) => {
          const active = viewMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setViewMode(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${
                active
                  ? 'text-[var(--accent-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="activeViewPill"
                  transition={SPRING_SNAPPY}
                  className="absolute inset-0 rounded-lg bg-[var(--accent-soft)] pointer-events-none"
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                {item.icon}
                <span>{item.label}</span>
              </span>
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Compact Right Power Actions & Primary CTA */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="hidden xl:flex items-center gap-0.5 me-0.5">
          <button
            type="button"
            onClick={undo}
            disabled={past.length === 0}
            aria-label={t.undo}
            title={`${t.undo} (Ctrl+Z)`}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] disabled:opacity-30 disabled:pointer-events-none active:scale-[0.95] transition-all cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            aria-label={t.redo}
            title={`${t.redo} (Ctrl+Shift+Z)`}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] disabled:opacity-30 disabled:pointer-events-none active:scale-[0.95] transition-all cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => openFocusMode(pomodoro.attachedTaskId)}
          aria-label={t.focusMode}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${
            pomodoro.isRunning
              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
          }`}
        >
          <Timer className="w-3.5 h-3.5" />
          <span className="font-mono-num hidden sm:inline">
            {pomodoro.isRunning ? timerStr : t.focusMode}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          aria-label={t.commandPalette}
          title={`${t.commandPalette} (Ctrl+K)`}
          className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] active:scale-[0.97] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Command className="w-3.5 h-3.5" />
          <span className="font-mono-num">K</span>
        </button>

        <button
          type="button"
          onClick={handleNewTask}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg hover:opacity-92 active:scale-[0.97] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.newTask}</span>
        </button>
      </div>
    </header>
  );
}
