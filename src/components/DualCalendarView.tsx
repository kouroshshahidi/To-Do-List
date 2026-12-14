import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
} from 'lucide-react';
import type { CalendarSystem, FilterState, Priority, Task } from '../types';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import {
  addDays,
  formatDualDate,
  formatDualMonthHeader,
  getDayOfWeek,
  getGregorianMonthGrid,
  getJalaliMonthGrid,
  getTodayIso,
  getWeekGrid,
  GREGORIAN_MONTHS_SHORT_EN,
  GREGORIAN_WEEKDAYS_SHORT_EN,
  GREGORIAN_WEEKDAYS_SHORT_FA,
  JALALI_MONTHS_EN,
  JALALI_MONTHS_FA,
  JALALI_WEEKDAYS_SHORT_EN,
  JALALI_WEEKDAYS_SHORT_FA,
  parseIsoDate,
  stepMonth,
  toJalali,
  WEEKDAY_NAMES_EN,
  WEEKDAY_NAMES_FA,
} from '../utils/calendar';
import { resolveDateFilterBounds } from '../utils/taskFilters';
import { EASE_OUT, SPRING_SNAPPY } from '../utils/motion';
import { AnimatedCheckbox, PriorityIndicator } from './TaskIndicators';

const EVENT_STRIP_STYLE: Record<Priority, { bg: string; border: string; dot: string }> = {
  P1: {
    bg: 'bg-[#E15B64]/10 hover:bg-[#E15B64]/16 text-[var(--text-primary)]',
    border: 'border-s-2 border-[#E15B64]/75',
    dot: 'bg-[#E15B64]',
  },
  P2: {
    bg: 'bg-[#D99B38]/10 hover:bg-[#D99B38]/16 text-[var(--text-primary)]',
    border: 'border-s-2 border-[#D99B38]/75',
    dot: 'bg-[#D99B38]',
  },
  P3: {
    bg: 'bg-[#6D7FA3]/12 hover:bg-[#6D7FA3]/18 text-[var(--text-primary)]',
    border: 'border-s-2 border-[#6D7FA3]/75',
    dot: 'bg-[#6D7FA3]',
  },
  P4: {
    bg: 'bg-[var(--bg-pill)] hover:bg-[var(--bg-surface-hover)] text-[var(--text-secondary)]',
    border: 'border-s-2 border-[var(--text-muted)]/60',
    dot: 'bg-[var(--text-muted)]',
  },
};

export function DualCalendarView({ visibleTasks }: { visibleTasks: Task[] }) {
  const { settings, filters, projects, addTask, setFilters, toggleTaskComplete, setSelectedTaskId } = useAppStore();
  const t = getTranslations(settings.language);
  const todayIso = getTodayIso();

  const [primaryCal, setPrimaryCal] = useState<CalendarSystem>(settings.defaultCalendar);
  const [gridMode, setGridMode] = useState<'month' | 'week'>('month');
  const [anchorIso, setAnchorIso] = useState(todayIso);
  const [selectedDayIso, setSelectedDayIso] = useState(todayIso);
  const [navDirection, setNavDirection] = useState<1 | -1>(1);
  const [quickTitle, setQuickTitle] = useState('');
  const quickInputRef = useRef<HTMLInputElement>(null);

  const initJ = toJalali(anchorIso);
  const initG = parseIsoDate(anchorIso)!;
  const [jCursor, setJCursor] = useState({ year: initJ.jy, month: initJ.jm });
  const [gCursor, setGCursor] = useState({ year: initG.gy, month: initG.gm });

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    for (const task of visibleTasks) {
      const dateKey = task.dueDate ?? task.scheduledDate;
      if (!dateKey) continue;
      if (!map.has(dateKey)) map.set(dateKey, []);
      map.get(dateKey)!.push(task);
    }
    return map;
  }, [visibleTasks]);

  const cells = useMemo(() => {
    if (gridMode === 'week') {
      return getWeekGrid(anchorIso, primaryCal, todayIso);
    }
    return primaryCal === 'jalali'
      ? getJalaliMonthGrid(jCursor.year, jCursor.month, todayIso)
      : getGregorianMonthGrid(gCursor.year, gCursor.month, todayIso);
  }, [gridMode, anchorIso, primaryCal, jCursor, gCursor, todayIso]);

  const header = useMemo(() => {
    if (gridMode === 'week') {
      const start = cells[0].iso;
      const end = cells[6].iso;
      return {
        primary: formatDualDate(start, { lang: settings.language }),
        secondary: formatDualDate(end, { lang: settings.language }),
      };
    }
    return primaryCal === 'jalali'
      ? formatDualMonthHeader(jCursor.year, jCursor.month, 'jalali', settings.language)
      : formatDualMonthHeader(gCursor.year, gCursor.month, 'gregorian', settings.language);
  }, [gridMode, cells, primaryCal, jCursor, gCursor, settings.language]);

  const weekdays =
    primaryCal === 'jalali'
      ? settings.language === 'fa'
        ? JALALI_WEEKDAYS_SHORT_FA
        : JALALI_WEEKDAYS_SHORT_EN
      : settings.language === 'fa'
        ? GREGORIAN_WEEKDAYS_SHORT_FA
        : GREGORIAN_WEEKDAYS_SHORT_EN;

  const handleStep = (delta: number) => {
    setNavDirection(delta > 0 ? 1 : -1);
    if (gridMode === 'week') {
      const next = addDays(anchorIso, delta * 7);
      setAnchorIso(next);
      const j = toJalali(next);
      const g = parseIsoDate(next)!;
      setJCursor({ year: j.jy, month: j.jm });
      setGCursor({ year: g.gy, month: g.gm });
      return;
    }
    if (primaryCal === 'jalali') {
      setJCursor((c) => stepMonth(c.year, c.month, delta));
    } else {
      setGCursor((c) => stepMonth(c.year, c.month, delta));
    }
  };

  const handleGoToday = () => {
    setNavDirection(todayIso >= selectedDayIso ? 1 : -1);
    setAnchorIso(todayIso);
    setSelectedDayIso(todayIso);
    const j = toJalali(todayIso);
    const g = parseIsoDate(todayIso)!;
    setJCursor({ year: j.jy, month: j.jm });
    setGCursor({ year: g.gy, month: g.gm });
  };

  const handleAddForSelectedDay = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) {
      quickInputRef.current?.focus();
      return;
    }

    const newPriority: Priority =
      filters.priorities.length === 1 ? filters.priorities[0] : 'P3';
    const newStatusColumnId =
      filters.statusColumnIds.length === 1 ? filters.statusColumnIds[0] : undefined;

    addTask({
      title: trimmed,
      dueDate: selectedDayIso,
      scheduledDate: selectedDayIso,
      projectId: filters.projectId,
      tagIds: filters.tagIds.length > 0 ? [...filters.tagIds] : [],
      priority: newPriority,
      ...(newStatusColumnId ? { statusColumnId: newStatusColumnId } : {}),
    });

    // If active smart list, search, or date range filters would hide the newly added task on selectedDayIso,
    // clear only the conflicting filter so it appears immediately in both the agenda panel and calendar grid.
    const filterPatch: Partial<FilterState> = {};
    if (
      filters.smartList === 'completed' ||
      filters.smartList === 'archived' ||
      filters.smartList === 'nodate' ||
      (filters.smartList === 'today' && selectedDayIso !== todayIso) ||
      (filters.smartList === 'tomorrow' && selectedDayIso !== addDays(todayIso, 1)) ||
      (filters.smartList === 'overdue' && selectedDayIso >= todayIso) ||
      (filters.smartList === 'upcoming' && selectedDayIso < todayIso) ||
      (filters.smartList === 'inbox' && filters.projectId !== null)
    ) {
      filterPatch.smartList = 'all';
    }
    if (
      filters.search.trim() &&
      !trimmed.toLowerCase().includes(filters.search.trim().toLowerCase())
    ) {
      filterPatch.search = '';
    }
    if (filters.jalaliFilter.mode !== 'none') {
      const r = resolveDateFilterBounds(filters.jalaliFilter);
      if (r && (selectedDayIso < r.startIso || selectedDayIso > r.endIso)) {
        filterPatch.jalaliFilter = { ...filters.jalaliFilter, mode: 'none' };
      }
    }
    if (filters.gregorianFilter.mode !== 'none') {
      const r = resolveDateFilterBounds(filters.gregorianFilter);
      if (r && (selectedDayIso < r.startIso || selectedDayIso > r.endIso)) {
        filterPatch.gregorianFilter = { ...filters.gregorianFilter, mode: 'none' };
      }
    }
    if (Object.keys(filterPatch).length > 0) {
      setFilters(filterPatch);
    }

    setQuickTitle('');
    quickInputRef.current?.focus();
  };

  const selectedDayTasks = tasksByDate.get(selectedDayIso) ?? [];
  const selectedDayDow = getDayOfWeek(selectedDayIso);
  const selectedDaySubtitlePrefix =
    selectedDayIso === todayIso
      ? t.today
      : selectedDayIso === addDays(todayIso, 1)
        ? t.tomorrow
        : settings.language === 'fa'
          ? WEEKDAY_NAMES_FA[selectedDayDow]
          : WEEKDAY_NAMES_EN[selectedDayDow];
  const selectedDayCountLabel =
    selectedDayTasks.length === 1
      ? `1 ${t.taskLabel}`
      : `${selectedDayTasks.length} ${t.tasksLabel}`;

  const gridKey =
    gridMode === 'week'
      ? `week-${primaryCal}-${cells[0]?.iso ?? anchorIso}`
      : primaryCal === 'jalali'
        ? `j-${jCursor.year}-${jCursor.month}`
        : `g-${gCursor.year}-${gCursor.month}`;

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-6 py-5 space-y-4">
      {/* Dual-Calendar Toolbar & Simultaneous Month/Week Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="Previous period"
              className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-all duration-150 active:scale-[0.94] cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
            <button
              type="button"
              onClick={handleGoToday}
              className="px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] border-x border-[var(--border-hairline)] transition-all duration-150 active:scale-[0.97] cursor-pointer"
            >
              {t.goToToday}
            </button>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="Next period"
              className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-all duration-150 active:scale-[0.94] cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
            </button>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={gridKey}
              initial={{ opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.15, ease: EASE_OUT }}
              className="ms-2 flex flex-wrap items-baseline gap-x-2"
            >
              <h2 className="text-[15px] font-display font-semibold text-[var(--text-primary)] font-mono-num">
                {header.primary}
              </h2>
              <span className="text-[var(--text-muted)] text-xs" aria-hidden="true">·</span>
              <p className="text-xs font-mono-num text-[var(--text-muted)]" dir="ltr">
                {gridMode === 'month' ? header.secondary : `→ ${header.secondary}`}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Primary Grid Switcher: Jalali vs Gregorian with Gliding Pill */}
          <div className="flex items-center gap-0.5 p-1 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg">
            {(
              [
                ['jalali', t.jalaliCalendar],
                ['gregorian', t.gregorianCalendar],
              ] as const
            ).map(([calId, label]) => {
              const active = primaryCal === calId;
              return (
                <button
                  key={calId}
                  type="button"
                  onClick={() => setPrimaryCal(calId)}
                  className={`relative px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap active:scale-[0.97] cursor-pointer ${
                    active
                      ? 'text-[var(--accent-text)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="calendarPrimaryPill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-md bg-[var(--accent-soft)] border border-[var(--accent-border)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Monthly vs Weekly Switcher with Gliding Pill */}
          <div className="flex items-center gap-0.5 p-1 bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-lg">
            {(
              [
                ['month', t.monthView],
                ['week', t.weekView],
              ] as const
            ).map(([modeId, label]) => {
              const active = gridMode === modeId;
              return (
                <button
                  key={modeId}
                  type="button"
                  onClick={() => setGridMode(modeId)}
                  className={`relative px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap active:scale-[0.97] cursor-pointer ${
                    active
                      ? 'text-[var(--accent-text)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="calendarGridModePill"
                      transition={SPRING_SNAPPY}
                      className="absolute inset-0 rounded-md bg-[var(--accent-soft)] border border-[var(--accent-border)]"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10">{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Grid + Selected Day Agenda Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4 items-start">
        <div className="xl:col-span-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
          {/* Weekday Header Row */}
          <div className="grid grid-cols-7 border-b border-[var(--border-hairline)] bg-[var(--bg-sidebar)]">
            {weekdays.map((wd) => (
              <div
                key={wd}
                className="py-2 text-center text-[11px] font-medium text-[var(--text-muted)]"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Calendar Cells displaying BOTH Jalali & Gregorian numbers in clean Latin numerals */}
          <div className="overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={gridKey}
                initial={{ opacity: 0, x: navDirection * 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: navDirection * -14 }}
                transition={{ duration: 0.18, ease: EASE_OUT }}
                className="grid grid-cols-7 divide-x divide-y divide-[var(--border-hairline)]"
              >
                {cells.map((cell) => {
                  const dayTasks = tasksByDate.get(cell.iso) ?? [];
                  const isSelected = cell.iso === selectedDayIso;

                  // Full Jalali month name on day 1 (never truncated "Aza")
                  const jMonthLabel =
                    cell.jalali.jd === 1
                      ? settings.language === 'fa'
                        ? JALALI_MONTHS_FA[cell.jalali.jm - 1]
                        : JALALI_MONTHS_EN[cell.jalali.jm - 1]
                      : '';
                  const gMonthLabel =
                    cell.gregorian.gd === 1 ? GREGORIAN_MONTHS_SHORT_EN[cell.gregorian.gm - 1] : '';

                  const primaryDay =
                    primaryCal === 'jalali'
                      ? `${cell.jalali.jd}${jMonthLabel ? ` ${jMonthLabel}` : ''}`
                      : `${cell.gregorian.gd}${gMonthLabel ? ` ${gMonthLabel}` : ''}`;
                  const secondaryDay =
                    primaryCal === 'jalali'
                      ? `${gMonthLabel ? `${gMonthLabel} ` : ''}${cell.gregorian.gd}`
                      : `${cell.jalali.jd}${jMonthLabel ? ` ${jMonthLabel}` : ''}`;

                  return (
                    <div
                      key={cell.iso}
                      onClick={() => setSelectedDayIso(cell.iso)}
                      className={`relative p-2 transition-colors duration-150 cursor-pointer ${
                        gridMode === 'week' ? 'min-h-[280px]' : 'min-h-[108px]'
                      } ${
                        cell.isToday
                          ? 'bg-[var(--accent-soft)]'
                          : cell.isCurrentMonth
                            ? 'bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-hover)]/70'
                            : 'bg-[var(--bg-sidebar)]/65 opacity-45'
                      }`}
                    >
                      {isSelected && (
                        <motion.span
                          layoutId="calendarSelectedRing"
                          transition={SPRING_SNAPPY}
                          className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-[var(--accent)] bg-[var(--accent-soft)]/50 z-0"
                          aria-hidden="true"
                        />
                      )}

                      {/* Dual Day Numbers Header */}
                      <div className="relative z-10 flex items-baseline justify-between gap-1 mb-1.5">
                        <span
                          className={`text-xs font-mono-num leading-none ${
                            cell.isToday
                              ? 'px-1.5 py-0.5 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold ring-1 ring-[var(--accent-border)]'
                              : 'text-[var(--text-primary)] font-medium'
                          }`}
                        >
                          {primaryDay}
                        </span>
                        <span className="text-[10.5px] font-mono-num text-[var(--text-muted)]">
                          {secondaryDay}
                        </span>
                      </div>

                      {/* Sleek Left-Accented Translucent Task Strips */}
                      <div className="relative z-10 space-y-1">
                        {dayTasks.slice(0, gridMode === 'week' ? 8 : 3).map((tk) => {
                          const strip = EVENT_STRIP_STYLE[tk.priority];
                          return (
                            <button
                              key={tk.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTaskId(tk.id);
                              }}
                              className={`w-full flex items-center gap-1.5 text-start text-[11px] px-1.5 py-1 rounded-sm transition-all duration-150 active:scale-[0.98] cursor-pointer ${strip.bg} ${strip.border} ${
                                tk.completed ? 'line-through opacity-50' : ''
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${strip.dot}`} />
                              <span className="truncate">{tk.title}</span>
                            </button>
                          );
                        })}
                        {dayTasks.length > (gridMode === 'week' ? 8 : 3) && (
                          <div className="text-[10px] font-mono-num text-[var(--text-muted)] ps-1">
                            +{dayTasks.length - (gridMode === 'week' ? 8 : 3)} more
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Selected Day Agenda Inspector (Single Clean Primary Heading + Contextual Subtitle, Zero Duplicate Dates) */}
        <aside className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3.5">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`day-header-${selectedDayIso}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.14, ease: EASE_OUT }}
              className="pb-3 border-b border-[var(--border-hairline)]"
            >
              <div className="text-[13.5px] font-semibold text-[var(--text-primary)] font-mono-num" dir="ltr">
                {formatDualDate(selectedDayIso, {
                  style: 'long',
                  lang: settings.language,
                }).replace(' | ', ' · ')}
              </div>
              <div className="text-xs text-[var(--text-muted)] font-mono-num mt-1">
                {selectedDaySubtitlePrefix} · {selectedDayCountLabel}
              </div>
            </motion.div>
          </AnimatePresence>

          <form onSubmit={handleAddForSelectedDay} className="flex items-center gap-1.5 min-w-0">
            <input
              ref={quickInputRef}
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddForSelectedDay();
                }
              }}
              placeholder={t.addTaskForDay}
              aria-label={t.addTaskForDay}
              className="min-w-0 flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)] transition-colors"
            />
            <button
              type="button"
              onClick={() => handleAddForSelectedDay()}
              aria-label={t.add}
              title={t.addTaskForDay}
              className="shrink-0 p-1.5 rounded-lg transition-all duration-150 cursor-pointer hover:opacity-90 active:scale-[0.94]"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              <Plus className="w-4 h-4" />
            </button>
          </form>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`day-list-${selectedDayIso}`}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15, ease: EASE_OUT }}
            >
              {selectedDayTasks.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-6 text-center">{t.noTasksForDay}</p>
              ) : (
                <div className="flex flex-col">
                  <AnimatePresence initial={false}>
                    {selectedDayTasks.map((tk) => {
                      const proj = tk.projectId ? projectMap.get(tk.projectId) : null;
                      const projName = proj
                        ? settings.language === 'fa' && proj.nameFa
                          ? proj.nameFa
                          : proj.name
                        : null;
                      return (
                        <motion.div
                          key={tk.id}
                          layout="position"
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, height: 0, paddingBottom: 0, overflow: 'hidden' }}
                          transition={{ duration: 0.16, ease: EASE_OUT, layout: SPRING_SNAPPY }}
                          className="pb-2 last:pb-0"
                        >
                          <div className="flex items-start gap-2.5 p-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-sidebar)]/60 hover:bg-[var(--bg-surface-hover)] hover:border-[var(--border-strong)] transition-all duration-150">
                            <AnimatedCheckbox
                              size="sm"
                              checked={tk.completed}
                              onChange={() => toggleTaskComplete(tk.id)}
                              ariaLabel={`Toggle "${tk.title}"`}
                              className="mt-0.5"
                            />
                            <div className="flex-1 min-w-0">
                              <button
                                type="button"
                                onClick={() => setSelectedTaskId(tk.id)}
                                className={`block w-full text-start text-xs font-medium leading-snug hover:text-[var(--accent-text)] transition-all duration-200 cursor-pointer ${
                                  tk.completed
                                    ? 'line-through text-[var(--text-muted)] opacity-65'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {tk.title}
                              </button>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-[var(--text-muted)]">
                                <PriorityIndicator priority={tk.priority} />
                                {projName && (
                                  <>
                                    <span aria-hidden="true" className="opacity-40">·</span>
                                    <span className="truncate">{projName}</span>
                                  </>
                                )}
                                {tk.reminderAt && (
                                  <>
                                    <span aria-hidden="true" className="opacity-40">·</span>
                                    <span className="inline-flex items-center gap-0.5 font-mono-num">
                                      <Clock className="w-2.5 h-2.5" />
                                      {tk.reminderAt.split('T')[1]?.slice(0, 5)}
                                    </span>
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
            </motion.div>
          </AnimatePresence>
        </aside>
      </div>
    </div>
  );
}
