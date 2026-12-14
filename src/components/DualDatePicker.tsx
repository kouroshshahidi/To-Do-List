import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { CalendarSystem, Language } from '../types';
import {
  addDays,
  formatDualDate,
  formatDualMonthHeader,
  getGregorianMonthGrid,
  getJalaliMonthGrid,
  getTodayIso,
  GREGORIAN_WEEKDAYS_SHORT_EN,
  GREGORIAN_WEEKDAYS_SHORT_FA,
  JALALI_WEEKDAYS_SHORT_EN,
  JALALI_WEEKDAYS_SHORT_FA,
  parseIsoDate,
  stepMonth,
  toJalali,
} from '../utils/calendar';
import { getTranslations } from '../i18n/translations';
import { popoverVariants } from '../utils/motion';

interface DualDatePickerProps {
  value: string | null;
  onChange: (iso: string | null) => void;
  defaultCalendar?: CalendarSystem;
  lang: Language;
  persianDigits?: boolean;
  label?: string;
  placeholder?: string;
  compact?: boolean;
  borderless?: boolean;
  id?: string;
}

export function DualDatePicker({
  value,
  onChange,
  defaultCalendar = 'jalali',
  lang,
  label,
  placeholder,
  compact = false,
  borderless = false,
  id,
}: DualDatePickerProps) {
  const t = getTranslations(lang);
  const todayIso = getTodayIso();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<CalendarSystem>(defaultCalendar);

  const anchorIso = value ?? todayIso;
  const initJ = toJalali(anchorIso);
  const initG = parseIsoDate(anchorIso)!;

  const [jCursor, setJCursor] = useState({ year: initJ.jy, month: initJ.jm });
  const [gCursor, setGCursor] = useState({ year: initG.gy, month: initG.gm });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const iso = value ?? todayIso;
    const j = toJalali(iso);
    const g = parseIsoDate(iso);
    setJCursor({ year: j.jy, month: j.jm });
    if (g) setGCursor({ year: g.gy, month: g.gm });
  }, [value, todayIso]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const cells =
    mode === 'jalali'
      ? getJalaliMonthGrid(jCursor.year, jCursor.month, todayIso)
      : getGregorianMonthGrid(gCursor.year, gCursor.month, todayIso);

  const header =
    mode === 'jalali'
      ? formatDualMonthHeader(jCursor.year, jCursor.month, 'jalali', lang)
      : formatDualMonthHeader(gCursor.year, gCursor.month, 'gregorian', lang);

  const weekdays =
    mode === 'jalali'
      ? lang === 'fa'
        ? JALALI_WEEKDAYS_SHORT_FA
        : JALALI_WEEKDAYS_SHORT_EN
      : lang === 'fa'
        ? GREGORIAN_WEEKDAYS_SHORT_FA
        : GREGORIAN_WEEKDAYS_SHORT_EN;

  const handleStep = (delta: number) => {
    if (mode === 'jalali') {
      setJCursor((c) => stepMonth(c.year, c.month, delta));
    } else {
      setGCursor((c) => stepMonth(c.year, c.month, delta));
    }
  };

  const handleSwitchMode = (nextMode: CalendarSystem) => {
    setMode(nextMode);
    const syncIso = value ?? todayIso;
    const j = toJalali(syncIso);
    const g = parseIsoDate(syncIso);
    setJCursor({ year: j.jy, month: j.jm });
    if (g) setGCursor({ year: g.gy, month: g.gm });
  };

  const selectDate = (iso: string) => {
    onChange(iso);
    setOpen(false);
  };

  const formattedValue = value
    ? formatDualDate(value, { style: 'compact', lang })
    : '';

  return (
    <div ref={containerRef} className="relative">
      {label && (
        <label
          htmlFor={id}
          className="block text-[11px] font-medium text-[var(--text-muted)] mb-1"
        >
          {label}
        </label>
      )}
      <div className="flex items-center gap-1">
        <button
          id={id}
          type="button"
          onClick={() => setOpen((o) => !o)}
          className={`flex-1 flex items-center justify-between gap-2 text-start rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${
            borderless
              ? 'border border-transparent hover:bg-[var(--bg-surface-hover)] px-2 py-1 text-xs'
              : `border border-[var(--border-hairline)] bg-[var(--bg-input)] hover:border-[var(--border-strong)] ${
                  compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm'
                }`
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <CalendarIcon className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
            {formattedValue ? (
              <span className="font-mono-num text-[var(--text-primary)] truncate" dir="ltr">
                {formattedValue}
              </span>
            ) : (
              <span className="text-[var(--text-muted)] truncate">
                {placeholder ?? t.pickDate}
              </span>
            )}
          </span>
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={t.clearDate}
            className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] rounded-md hover:bg-[var(--bg-surface-subtle)] transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            key="dual-date-picker-popover"
            role="dialog"
            aria-label={t.pickDate}
            variants={popoverVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute z-50 mt-1.5 w-[312px] bg-[var(--bg-surface)] border border-[var(--border-strong)] rounded-xl shadow-2xl p-3 end-0 sm:start-0 sm:end-auto origin-top"
          >
          {/* Mode Toggle: Jalali vs Gregorian */}
          <div className="flex items-center gap-1 p-1 bg-[var(--bg-sidebar)] border border-[var(--border-hairline)] rounded-lg mb-3">
            <button
              type="button"
              onClick={() => handleSwitchMode('jalali')}
              className={`flex-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'jalali'
                  ? 'bg-[var(--bg-surface-hover)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              {t.jalaliCalendar}
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode('gregorian')}
              className={`flex-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'gregorian'
                  ? 'bg-[var(--bg-surface-hover)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              {t.gregorianCalendar}
            </button>
          </div>

          {/* Month Navigation with Dual Header */}
          <div className="flex items-center justify-between mb-2.5">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              aria-label="Previous month"
              className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>
            <div className="text-center leading-tight">
              <div className="text-xs font-semibold text-[var(--text-primary)] font-mono-num">
                {header.primary}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] font-mono-num">
                {header.secondary}
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleStep(1)}
              aria-label="Next month"
              className="p-1.5 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-0.5 mb-1">
            {weekdays.map((wd) => (
              <div
                key={wd}
                className="text-center text-[11px] font-medium text-[var(--text-muted)] py-1"
              >
                {wd}
              </div>
            ))}
          </div>

          {/* Day Grid displaying BOTH Jalali and Gregorian day numbers in Latin numerals */}
          <div className="grid grid-cols-7 gap-0.5">
            {cells.map((cell) => {
              const isSelected = value === cell.iso;
              const primaryNum =
                mode === 'jalali' ? String(cell.jalali.jd) : String(cell.gregorian.gd);
              const secondaryNum =
                mode === 'jalali' ? String(cell.gregorian.gd) : String(cell.jalali.jd);

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => selectDate(cell.iso)}
                  title={formatDualDate(cell.iso, { style: 'long', lang })}
                  className={`flex flex-col items-center justify-center py-1 rounded-md transition-all duration-150 active:scale-[0.94] text-center cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${
                    isSelected
                      ? 'font-semibold'
                      : cell.isToday
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold ring-1 ring-inset ring-[var(--accent-border)]'
                        : cell.isCurrentMonth
                          ? 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)]'
                          : 'text-[var(--text-muted)] opacity-45 hover:bg-[var(--bg-surface-subtle)]'
                  }`}
                  style={
                    isSelected
                      ? { backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }
                      : undefined
                  }
                >
                  <span className="text-xs leading-none font-mono-num">{primaryNum}</span>
                  <span
                    className={`text-[9px] leading-tight mt-0.5 font-mono-num ${
                      isSelected ? 'opacity-80' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {secondaryNum}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick Jump Footer + Synced Preview */}
          <div className="mt-2.5 pt-2.5 border-t border-[var(--border-hairline)] space-y-2">
            {value && (
              <div
                className="text-[11px] text-center text-[var(--text-secondary)] font-mono-num bg-[var(--bg-sidebar)] rounded-md py-1 px-2"
                dir="ltr"
              >
                {formatDualDate(value, { style: 'compact', lang })}
              </div>
            )}
            <div className="flex items-center justify-between gap-1 text-xs">
              <button
                type="button"
                onClick={() => selectDate(todayIso)}
                className="px-2 py-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] font-medium"
              >
                {t.today}
              </button>
              <button
                type="button"
                onClick={() => selectDate(addDays(todayIso, 1))}
                className="px-2 py-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] font-medium"
              >
                {t.tomorrow}
              </button>
              <button
                type="button"
                onClick={() => selectDate(addDays(todayIso, 7))}
                className="px-2 py-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] font-medium font-mono-num"
              >
                +7d
              </button>
              {value && (
                <button
                  type="button"
                  onClick={() => {
                    onChange(null);
                    setOpen(false);
                  }}
                  className="px-2 py-1 rounded-md text-[#E15B64] hover:bg-[var(--bg-surface-hover)] font-medium"
                >
                  {t.clearDate}
                </button>
              )}
            </div>
          </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
