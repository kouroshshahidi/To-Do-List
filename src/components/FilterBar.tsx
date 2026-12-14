import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BookmarkPlus,
  CalendarRange,
  Check,
  Filter,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import type { CalendarSystem, GroupBy, Priority } from '../types';
import { useAppStore } from '../store/useAppStore';
import { getTranslations } from '../i18n/translations';
import { formatDualDate, getTodayIso } from '../utils/calendar';
import { resolveDateFilterBounds } from '../utils/taskFilters';
import { chipVariants, EASE_OUT, popoverVariants, SPRING_SNAPPY } from '../utils/motion';
import { DualDatePicker } from './DualDatePicker';
import { PRIORITY_STYLE } from './TaskIndicators';

export function FilterBar() {
  const {
    filters,
    tags,
    columns,
    groupBy,
    viewMode,
    settings,
    setFilters,
    setGroupBy,
    toggleTagFilter,
    togglePriorityFilter,
    resetFilters,
    saveCurrentFilterPreset,
  } = useAppStore();

  const t = getTranslations(settings.language);
  const [filtersPopoverOpen, setFiltersPopoverOpen] = useState(false);
  const [activeCalTab, setActiveCalTab] = useState<CalendarSystem>(settings.defaultCalendar);
  const [savingPreset, setSavingPreset] = useState(false);
  const [presetName, setPresetName] = useState('');
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!filtersPopoverOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setFiltersPopoverOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFiltersPopoverOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [filtersPopoverOpen]);

  const jalaliBounds = useMemo(
    () => resolveDateFilterBounds(filters.jalaliFilter),
    [filters.jalaliFilter]
  );
  const gregBounds = useMemo(
    () => resolveDateFilterBounds(filters.gregorianFilter),
    [filters.gregorianFilter]
  );

  const popoverFilterCount =
    (jalaliBounds ? 1 : 0) +
    (gregBounds ? 1 : 0) +
    filters.tagIds.length +
    filters.statusColumnIds.length;

  const totalActiveFilterCount =
    popoverFilterCount + filters.priorities.length + (filters.search.trim() ? 1 : 0);

  const currentCalFilter =
    activeCalTab === 'jalali' ? filters.jalaliFilter : filters.gregorianFilter;

  const updateCalFilter = (patch: Partial<typeof currentCalFilter>) => {
    if (activeCalTab === 'jalali') {
      setFilters({ jalaliFilter: { ...filters.jalaliFilter, ...patch } });
    } else {
      setFilters({ gregorianFilter: { ...filters.gregorianFilter, ...patch } });
    }
  };

  const toggleStatusFilter = (colId: string) => {
    const exists = filters.statusColumnIds.includes(colId);
    setFilters({
      statusColumnIds: exists
        ? filters.statusColumnIds.filter((c) => c !== colId)
        : [...filters.statusColumnIds, colId],
    });
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!presetName.trim()) return;
    saveCurrentFilterPreset(presetName);
    setPresetName('');
    setSavingPreset(false);
  };

  const hasAppliedChips =
    Boolean(jalaliBounds) ||
    Boolean(gregBounds) ||
    filters.tagIds.length > 0 ||
    filters.statusColumnIds.length > 0;

  return (
    <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 lg:px-6 py-2.5 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        {/* Instant Full-Text Search */}
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => setFilters({ search: e.target.value })}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="w-full ps-8.5 pe-7 py-1.5 text-xs rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)] transition-colors"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => setFilters({ search: '' })}
              aria-label="Clear search"
              className="absolute top-1/2 -translate-y-1/2 end-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Sleek Filters Popover Trigger (Dual-Calendar + Tags + Status) */}
        <div ref={popoverRef} className="relative">
          <button
            type="button"
            onClick={() => setFiltersPopoverOpen((v) => !v)}
            aria-expanded={filtersPopoverOpen}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 cursor-pointer ${
              popoverFilterCount > 0 || filtersPopoverOpen
                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>{t.filters}</span>
            {popoverFilterCount > 0 && (
              <span className="px-1.5 py-0.2 text-[10px] font-mono-num font-semibold rounded-full bg-[var(--bg-pill)] text-[var(--text-primary)]">
                {popoverFilterCount}
              </span>
            )}
          </button>

          {/* Popover Panel */}
          <AnimatePresence>
            {filtersPopoverOpen && (
              <motion.div
                role="dialog"
                aria-label={t.dualCalendarFilter}
                variants={popoverVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="absolute z-40 mt-2 w-[340px] sm:w-[440px] start-0 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-2xl p-4 space-y-4 origin-top"
              >
              {/* Dual-Calendar Filter Section */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <CalendarRange className="w-3.5 h-3.5 text-[var(--accent-text)]" />
                    <span>{t.dualCalendarFilter}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setFiltersPopoverOpen(false)}
                    aria-label={t.close}
                    className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Switch between Jalali Filter and Gregorian Filter */}
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[var(--bg-sidebar)] border border-[var(--border-hairline)]">
                  <button
                    type="button"
                    onClick={() => setActiveCalTab('jalali')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      activeCalTab === 'jalali'
                        ? 'bg-[var(--bg-surface-hover)] text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    }`}
                  >
                    {t.jalaliCalendar} {jalaliBounds ? '•' : ''}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCalTab('gregorian')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      activeCalTab === 'gregorian'
                        ? 'bg-[var(--bg-surface-hover)] text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                    }`}
                  >
                    {t.gregorianCalendar} {gregBounds ? '•' : ''}
                  </button>
                </div>

                {/* Period Mode Buttons */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      ['none', t.filterOff],
                      ['day', t.filterDay],
                      ['week', t.filterWeek],
                      ['month', t.filterMonth],
                      ['range', t.filterRange],
                    ] as const
                  ).map(([modeId, label]) => (
                    <button
                      key={modeId}
                      type="button"
                      onClick={() =>
                        updateCalFilter({
                          mode: modeId,
                          anchorIso: currentCalFilter.anchorIso || getTodayIso(),
                        })
                      }
                      className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                        currentCalFilter.mode === modeId
                          ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {currentCalFilter.mode !== 'none' && currentCalFilter.mode !== 'range' && (
                  <div className="space-y-2">
                    <DualDatePicker
                      value={currentCalFilter.anchorIso}
                      onChange={(iso) => updateCalFilter({ anchorIso: iso ?? getTodayIso() })}
                      defaultCalendar={activeCalTab}
                      lang={settings.language}
                      compact
                    />
                    {(() => {
                      const bounds = resolveDateFilterBounds(currentCalFilter);
                      if (!bounds) return null;
                      return (
                        <div className="text-[11px] text-[var(--text-muted)] font-mono-num" dir="ltr">
                          {formatDualDate(bounds.startIso, { lang: settings.language })}
                          {bounds.startIso !== bounds.endIso &&
                            ` → ${formatDualDate(bounds.endIso, { lang: settings.language })}`}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {currentCalFilter.mode === 'range' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <DualDatePicker
                      label={t.startDate}
                      value={currentCalFilter.startIso}
                      onChange={(iso) => updateCalFilter({ startIso: iso })}
                      defaultCalendar={activeCalTab}
                      lang={settings.language}
                      compact
                    />
                    <DualDatePicker
                      label={t.endDate}
                      value={currentCalFilter.endIso}
                      onChange={(iso) => updateCalFilter({ endIso: iso })}
                      defaultCalendar={activeCalTab}
                      lang={settings.language}
                      compact
                    />
                  </div>
                )}
              </div>

              {/* Tags Filter inside Popover */}
              {tags.length > 0 && (
                <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
                  <div className="text-[11px] font-medium text-[var(--text-muted)]">{t.tags}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {tags.map((tag) => {
                      const active = filters.tagIds.includes(tag.id);
                      const label = settings.language === 'fa' && tag.nameFa ? tag.nameFa : tag.name;
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          onClick={() => toggleTagFilter(tag.id)}
                          aria-pressed={active}
                          className={`px-2 py-1 text-[11px] rounded-md border transition-colors ${
                            active
                              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-pill)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          #{label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Status Columns Filter inside Popover */}
              {columns.length > 0 && (
                <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
                  <div className="text-[11px] font-medium text-[var(--text-muted)]">{t.status}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {columns.map((col) => {
                      const active = filters.statusColumnIds.includes(col.id);
                      const label = settings.language === 'fa' && col.titleFa ? col.titleFa : col.title;
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => toggleStatusFilter(col.id)}
                          aria-pressed={active}
                          className={`px-2 py-1 text-[11px] rounded-md border transition-colors ${
                            active
                              ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                              : 'border-[var(--border-hairline)] bg-[var(--bg-pill)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Footer reset */}
              {totalActiveFilterCount > 0 && (
                <div className="pt-2.5 border-t border-[var(--border-hairline)] flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      resetFilters();
                      setFiltersPopoverOpen(false);
                    }}
                    className="flex items-center gap-1.5 text-xs text-[#E15B64] hover:opacity-85"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>{t.clearFilters}</span>
                  </button>
                </div>
              )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Compact Priority Filter Toggles */}
        <div
          role="group"
          aria-label={t.priority}
          className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)]"
        >
          {(['P1', 'P2', 'P3', 'P4'] as Priority[]).map((p) => {
            const active = filters.priorities.includes(p);
            return (
              <button
                key={p}
                type="button"
                onClick={() => togglePriorityFilter(p)}
                aria-pressed={active}
                className={`px-2 py-1 text-[11px] font-medium font-mono-num rounded-md transition-all duration-150 active:scale-[0.95] whitespace-nowrap cursor-pointer ${
                  active
                    ? `bg-[var(--bg-surface-hover)] ${PRIORITY_STYLE[p].text}`
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        <span className="hidden md:block h-4 w-px bg-[var(--border-hairline)]" aria-hidden="true" />

        {/* Grouping Selector (List View) */}
        {viewMode === 'list' && (
          <select
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value as GroupBy)}
            aria-label={t.groupBy}
            className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-border)]"
          >
            <option value="date">{t.groupBy}: {t.groupDate}</option>
            <option value="priority">{t.groupBy}: {t.groupPriority}</option>
            <option value="project">{t.groupBy}: {t.groupProject}</option>
            <option value="tag">{t.groupBy}: {t.groupTag}</option>
            <option value="none">{t.groupBy}: {t.groupNone}</option>
          </select>
        )}

        {/* Show Completed Toggle */}
        <button
          type="button"
          onClick={() => setFilters({ showCompleted: !filters.showCompleted })}
          aria-pressed={filters.showCompleted}
          className={`hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-all duration-150 active:scale-[0.97] whitespace-nowrap cursor-pointer ${
            filters.showCompleted
              ? 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              : 'border-[var(--border-hairline)] bg-transparent text-[var(--text-muted)]'
          }`}
        >
          <Check
            className={`w-3.5 h-3.5 transition-colors duration-150 ${
              filters.showCompleted ? 'text-[var(--accent-text)]' : 'opacity-35'
            }`}
          />
          <span>{t.showCompleted}</span>
        </button>

        {/* Save Filter Preset */}
        {!savingPreset ? (
          <button
            type="button"
            onClick={() => setSavingPreset(true)}
            className="hidden md:flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-lg transition-all duration-150 active:scale-[0.97] whitespace-nowrap cursor-pointer"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>{t.savePreset}</span>
          </button>
        ) : (
          <form onSubmit={handleSavePreset} className="flex items-center gap-1">
            <input
              type="text"
              value={presetName}
              onChange={(e) => setPresetName(e.target.value)}
              placeholder={t.presetNamePlaceholder}
              autoFocus
              className="px-2.5 py-1 text-xs rounded-lg border border-[var(--accent-border)] bg-[var(--bg-input)] text-[var(--text-primary)] w-32 focus:outline-none"
            />
            <button
              type="submit"
              className="px-2.5 py-1 text-xs font-medium rounded-lg"
              style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
            >
              {t.save}
            </button>
            <button
              type="button"
              onClick={() => setSavingPreset(false)}
              aria-label={t.cancel}
              className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        )}

        {/* Clear All Filters (only when active) */}
        {totalActiveFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-[#E15B64] hover:opacity-85 rounded-lg transition-opacity whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden sm:inline">{t.clearFilters}</span>
          </button>
        )}
      </div>

      {/* Slim Dismissible Filter Chips (rendered ONLY when an advanced filter is actually applied) */}
      <AnimatePresence initial={false}>
        {hasAppliedChips && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.16, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <AnimatePresence mode="popLayout" initial={false}>
                {jalaliBounds && (
                  <motion.span
                    key="chip-jalali"
                    layout
                    variants={chipVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    transition={{ layout: SPRING_SNAPPY }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                  >
                    <span className="font-medium">{t.jalaliCalendar}:</span>
                    <span className="font-mono-num" dir="ltr">
                      {formatDualDate(jalaliBounds.startIso, { lang: settings.language })}
                      {jalaliBounds.startIso !== jalaliBounds.endIso &&
                        ` → ${formatDualDate(jalaliBounds.endIso, { lang: settings.language })}`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFilters({
                          jalaliFilter: { ...filters.jalaliFilter, mode: 'none', startIso: null, endIso: null },
                        })
                      }
                      aria-label="Clear Jalali date filter"
                      className="hover:opacity-70 active:scale-90 transition-transform"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </motion.span>
                )}

                {gregBounds && (
                  <motion.span
                    key="chip-greg"
                    layout
                    variants={chipVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    transition={{ layout: SPRING_SNAPPY }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] rounded-md border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]"
                  >
                    <span className="font-medium">{t.gregorianCalendar}:</span>
                    <span className="font-mono-num" dir="ltr">
                      {formatDualDate(gregBounds.startIso, { lang: settings.language })}
                      {gregBounds.startIso !== gregBounds.endIso &&
                        ` → ${formatDualDate(gregBounds.endIso, { lang: settings.language })}`}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFilters({
                          gregorianFilter: { ...filters.gregorianFilter, mode: 'none', startIso: null, endIso: null },
                        })
                      }
                      aria-label="Clear Gregorian date filter"
                      className="hover:opacity-70 active:scale-90 transition-transform"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </motion.span>
                )}

                {filters.tagIds.map((tagId) => {
                  const tg = tags.find((x) => x.id === tagId);
                  if (!tg) return null;
                  const label = settings.language === 'fa' && tg.nameFa ? tg.nameFa : tg.name;
                  return (
                    <motion.span
                      key={`chip-tag-${tagId}`}
                      layout
                      variants={chipVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      transition={{ layout: SPRING_SNAPPY }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-pill)] text-[var(--text-secondary)]"
                    >
                      <span>#{label}</span>
                      <button
                        type="button"
                        onClick={() => toggleTagFilter(tagId)}
                        aria-label={`Remove tag filter ${label}`}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] active:scale-90 transition-transform"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </motion.span>
                  );
                })}

                {filters.statusColumnIds.map((colId) => {
                  const col = columns.find((c) => c.id === colId);
                  if (!col) return null;
                  const label = settings.language === 'fa' && col.titleFa ? col.titleFa : col.title;
                  return (
                    <motion.span
                      key={`chip-col-${colId}`}
                      layout
                      variants={chipVariants}
                      initial="hidden"
                      animate="visible"
                      exit="exit"
                      transition={{ layout: SPRING_SNAPPY }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-pill)] text-[var(--text-secondary)]"
                    >
                      <span>{label}</span>
                      <button
                        type="button"
                        onClick={() => toggleStatusFilter(colId)}
                        aria-label={`Remove status filter ${label}`}
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] active:scale-90 transition-transform"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </motion.span>
                  );
                })}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
