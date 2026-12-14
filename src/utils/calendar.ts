import * as jalaali from 'jalaali-js';
import type { CalendarSystem, Language, RecurrenceRule } from '../types';

export interface JalaliParts {
  jy: number;
  jm: number; // 1..12
  jd: number; // 1..31
}

export interface GregorianParts {
  gy: number;
  gm: number; // 1..12
  gd: number; // 1..31
}

export interface DualCalendarCell {
  iso: string;
  jalali: JalaliParts;
  gregorian: GregorianParts;
  isCurrentMonth: boolean;
  isToday: boolean;
  dayOfWeek: number; // 0 = Sun ... 6 = Sat
}

export const JALALI_MONTHS_FA = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const;

export const JALALI_MONTHS_EN = [
  'Farvardin',
  'Ordibehesht',
  'Khordad',
  'Tir',
  'Mordad',
  'Shahrivar',
  'Mehr',
  'Aban',
  'Azar',
  'Dey',
  'Bahman',
  'Esfand',
] as const;

export const GREGORIAN_MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const GREGORIAN_MONTHS_SHORT_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const GREGORIAN_MONTHS_FA = [
  'ژانویه',
  'فوریه',
  'مارس',
  'آوریل',
  'مه',
  'ژوئن',
  'ژوئیه',
  'اوت',
  'سپتامبر',
  'اکتبر',
  'نوامبر',
  'دسامبر',
] as const;

/** Weekdays ordered Sat..Fri for Jalali calendar */
export const JALALI_WEEKDAYS_SHORT_FA = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'] as const;
export const JALALI_WEEKDAYS_SHORT_EN = ['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;

/** Weekdays ordered Mon..Sun for Gregorian calendar */
export const GREGORIAN_WEEKDAYS_SHORT_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const GREGORIAN_WEEKDAYS_SHORT_FA = ['د', 'س', 'چ', 'پ', 'ج', 'ش', 'ی'] as const;

/** JS Date.getDay() names (0=Sun..6=Sat) */
export const WEEKDAY_NAMES_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export const WEEKDAY_NAMES_FA = ['یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'] as const;

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function toLatinDigits(input: string): string {
  return input.replace(/[۰-۹]/g, (ch) => String(PERSIAN_DIGITS.indexOf(ch)));
}

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function parseIsoDate(iso: string): GregorianParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;
  const gy = Number(match[1]);
  const gm = Number(match[2]);
  const gd = Number(match[3]);
  if (gm < 1 || gm > 12 || gd < 1 || gd > 31) return null;
  const check = new Date(Date.UTC(gy, gm - 1, gd));
  if (
    check.getUTCFullYear() !== gy ||
    check.getUTCMonth() + 1 !== gm ||
    check.getUTCDate() !== gd
  ) {
    return null;
  }
  return { gy, gm, gd };
}

export function toIsoDate(gy: number, gm: number, gd: number): string {
  return `${String(gy).padStart(4, '0')}-${pad2(gm)}-${pad2(gd)}`;
}

export function gregorianMonthLength(gy: number, gm: number): number {
  return new Date(Date.UTC(gy, gm, 0)).getUTCDate();
}

export function jalaliMonthLength(jy: number, jm: number): number {
  return jalaali.jalaaliMonthLength(jy, jm);
}

export function isLeapJalaliYear(jy: number): boolean {
  return jalaali.isLeapJalaaliYear(jy);
}

export function toJalali(iso: string): JalaliParts {
  const g = parseIsoDate(iso);
  if (!g) {
    const today = parseIsoDate(getTodayIso())!;
    return jalaali.toJalaali(today.gy, today.gm, today.gd);
  }
  return jalaali.toJalaali(g.gy, g.gm, g.gd);
}

export function fromJalali(jy: number, jm: number, jd: number): string {
  const clampedDay = Math.min(Math.max(1, jd), jalaliMonthLength(jy, jm));
  const g = jalaali.toGregorian(jy, jm, clampedDay);
  return toIsoDate(g.gy, g.gm, g.gd);
}

export function addDays(iso: string, days: number): string {
  const g = parseIsoDate(iso);
  if (!g) return iso;
  const d = new Date(Date.UTC(g.gy, g.gm - 1, g.gd));
  d.setUTCDate(d.getUTCDate() + days);
  return toIsoDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

export function diffDays(isoA: string, isoB: string): number {
  const a = parseIsoDate(isoA);
  const b = parseIsoDate(isoB);
  if (!a || !b) return 0;
  const msA = Date.UTC(a.gy, a.gm - 1, a.gd);
  const msB = Date.UTC(b.gy, b.gm - 1, b.gd);
  return Math.round((msA - msB) / 86400000);
}

export function getDayOfWeek(iso: string): number {
  const g = parseIsoDate(iso);
  if (!g) return 0;
  return new Date(Date.UTC(g.gy, g.gm - 1, g.gd)).getUTCDay();
}

export function formatJalaliNumeric(iso: string, _persianDigits = false): string {
  const j = toJalali(iso);
  return `${j.jy}/${pad2(j.jm)}/${pad2(j.jd)}`;
}

export function formatJalaliLong(iso: string, lang: Language = 'en', _persianDigits = false): string {
  const j = toJalali(iso);
  const monthName = lang === 'fa' ? JALALI_MONTHS_FA[j.jm - 1] : JALALI_MONTHS_EN[j.jm - 1];
  const day = String(j.jd);
  const year = String(j.jy);
  return lang === 'fa' ? `${day} ${monthName} ${year}` : `${monthName} ${day}, ${year}`;
}

export function formatGregorianShort(iso: string, _lang: Language = 'en'): string {
  const g = parseIsoDate(iso);
  if (!g) return iso;
  return `${GREGORIAN_MONTHS_SHORT_EN[g.gm - 1]} ${g.gd}, ${g.gy}`;
}

export function formatGregorianNumeric(iso: string): string {
  const g = parseIsoDate(iso);
  if (!g) return iso;
  return `${g.gy}/${pad2(g.gm)}/${pad2(g.gd)}`;
}

/**
 * Core Requirement: Simultaneous dual-calendar date formatting with clean Latin numerals.
 * Example: 1405/09/17 | Dec 8, 2026
 */
export function formatDualDate(
  iso: string | null | undefined,
  options?: {
    style?: 'compact' | 'long';
    lang?: Language;
    persianDigits?: boolean;
  }
): string {
  if (!iso) return '';
  const style = options?.style ?? 'compact';
  const lang = options?.lang ?? 'en';

  const jalaliPart =
    style === 'long'
      ? formatJalaliLong(iso, lang, false)
      : formatJalaliNumeric(iso, false);
  const gregorianPart = formatGregorianShort(iso, lang);
  return `${jalaliPart} | ${gregorianPart}`;
}

export function formatDualDateTime(
  reminderAt: string | null | undefined,
  options?: { lang?: Language; persianDigits?: boolean }
): string {
  if (!reminderAt) return '';
  const [datePart, timePart] = reminderAt.split('T');
  if (!datePart) return '';
  const dualDate = formatDualDate(datePart, options);
  if (!timePart) return dualDate;
  const hhmm = timePart.slice(0, 5);
  return `${dualDate} · ${hhmm}`;
}

/**
 * Dual-Calendar Header for Month Views (shows primary month and overlapping secondary month(s))
 */
export function formatDualMonthHeader(
  year: number,
  month: number,
  calendar: CalendarSystem,
  lang: Language = 'en',
  _persianDigits = false
): { primary: string; secondary: string; combined: string } {
  if (calendar === 'jalali') {
    const startIso = fromJalali(year, month, 1);
    const endIso = fromJalali(year, month, jalaliMonthLength(year, month));
    const gStart = parseIsoDate(startIso)!;
    const gEnd = parseIsoDate(endIso)!;

    const jMonthName = lang === 'fa' ? JALALI_MONTHS_FA[month - 1] : JALALI_MONTHS_EN[month - 1];
    const primary = `${jMonthName} ${year}`;

    const secondary =
      gStart.gy === gEnd.gy
        ? gStart.gm === gEnd.gm
          ? `${GREGORIAN_MONTHS_SHORT_EN[gStart.gm - 1]} ${gStart.gy}`
          : `${GREGORIAN_MONTHS_SHORT_EN[gStart.gm - 1]} – ${GREGORIAN_MONTHS_SHORT_EN[gEnd.gm - 1]} ${gStart.gy}`
        : `${GREGORIAN_MONTHS_SHORT_EN[gStart.gm - 1]} ${gStart.gy} – ${GREGORIAN_MONTHS_SHORT_EN[gEnd.gm - 1]} ${gEnd.gy}`;

    return { primary, secondary, combined: `${primary} | ${secondary}` };
  } else {
    const startIso = toIsoDate(year, month, 1);
    const endIso = toIsoDate(year, month, gregorianMonthLength(year, month));
    const jStart = toJalali(startIso);
    const jEnd = toJalali(endIso);

    const primary = `${GREGORIAN_MONTHS_EN[month - 1]} ${year}`;
    const mNames = lang === 'fa' ? JALALI_MONTHS_FA : JALALI_MONTHS_EN;

    const secondary =
      jStart.jy === jEnd.jy
        ? jStart.jm === jEnd.jm
          ? `${mNames[jStart.jm - 1]} ${jStart.jy}`
          : `${mNames[jStart.jm - 1]} – ${mNames[jEnd.jm - 1]} ${jStart.jy}`
        : `${mNames[jStart.jm - 1]} ${jStart.jy} – ${mNames[jEnd.jm - 1]} ${jEnd.jy}`;

    return { primary, secondary, combined: `${secondary} | ${primary}` };
  }
}

/**
 * Generates a 42-cell (6-week) Jalali month grid (Saturday -> Friday).
 */
export function getJalaliMonthGrid(jy: number, jm: number, todayIso = getTodayIso()): DualCalendarCell[] {
  const firstIso = fromJalali(jy, jm, 1);
  // In JS getDay(): Sat=6, Sun=0, Mon=1, ..., Fri=5.
  // Offset from Saturday: (dow + 1) % 7 -> Sat=0, Sun=1, ..., Fri=6.
  const firstDow = getDayOfWeek(firstIso);
  const offset = (firstDow + 1) % 7;
  const gridStartIso = addDays(firstIso, -offset);

  const cells: DualCalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const iso = addDays(gridStartIso, i);
    const j = toJalali(iso);
    const g = parseIsoDate(iso)!;
    cells.push({
      iso,
      jalali: j,
      gregorian: g,
      isCurrentMonth: j.jy === jy && j.jm === jm,
      isToday: iso === todayIso,
      dayOfWeek: getDayOfWeek(iso),
    });
  }
  return cells;
}

/**
 * Generates a 42-cell (6-week) Gregorian month grid (Monday -> Sunday).
 */
export function getGregorianMonthGrid(gy: number, gm: number, todayIso = getTodayIso()): DualCalendarCell[] {
  const firstIso = toIsoDate(gy, gm, 1);
  // Offset from Monday: (dow + 6) % 7 -> Mon=0, Tue=1, ..., Sun=6.
  const firstDow = getDayOfWeek(firstIso);
  const offset = (firstDow + 6) % 7;
  const gridStartIso = addDays(firstIso, -offset);

  const cells: DualCalendarCell[] = [];
  for (let i = 0; i < 42; i++) {
    const iso = addDays(gridStartIso, i);
    const j = toJalali(iso);
    const g = parseIsoDate(iso)!;
    cells.push({
      iso,
      jalali: j,
      gregorian: g,
      isCurrentMonth: g.gy === gy && g.gm === gm,
      isToday: iso === todayIso,
      dayOfWeek: getDayOfWeek(iso),
    });
  }
  return cells;
}

/**
 * Generates a 7-day weekly grid (Saturday..Friday for Jalali, Monday..Sunday for Gregorian).
 */
export function getWeekGrid(
  anchorIso: string,
  calendar: CalendarSystem,
  todayIso = getTodayIso()
): DualCalendarCell[] {
  const dow = getDayOfWeek(anchorIso);
  const offset = calendar === 'jalali' ? (dow + 1) % 7 : (dow + 6) % 7;
  const startIso = addDays(anchorIso, -offset);

  const cells: DualCalendarCell[] = [];
  for (let i = 0; i < 7; i++) {
    const iso = addDays(startIso, i);
    const j = toJalali(iso);
    const g = parseIsoDate(iso)!;
    cells.push({
      iso,
      jalali: j,
      gregorian: g,
      isCurrentMonth: true,
      isToday: iso === todayIso,
      dayOfWeek: getDayOfWeek(iso),
    });
  }
  return cells;
}

/**
 * Returns exact { startIso, endIso } for Day, Week, or Month in EITHER Jalali OR Gregorian calendar.
 */
export function getCalendarRange(
  calendar: CalendarSystem,
  unit: 'day' | 'week' | 'month',
  anchorIso: string
): { startIso: string; endIso: string } {
  if (unit === 'day') {
    return { startIso: anchorIso, endIso: anchorIso };
  }

  if (unit === 'week') {
    const week = getWeekGrid(anchorIso, calendar, anchorIso);
    return { startIso: week[0].iso, endIso: week[6].iso };
  }

  // Month
  if (calendar === 'jalali') {
    const j = toJalali(anchorIso);
    const len = jalaliMonthLength(j.jy, j.jm);
    return {
      startIso: fromJalali(j.jy, j.jm, 1),
      endIso: fromJalali(j.jy, j.jm, len),
    };
  } else {
    const g = parseIsoDate(anchorIso)!;
    const len = gregorianMonthLength(g.gy, g.gm);
    return {
      startIso: toIsoDate(g.gy, g.gm, 1),
      endIso: toIsoDate(g.gy, g.gm, len),
    };
  }
}

export function stepMonth(
  year: number,
  month: number,
  delta: number
): { year: number; month: number } {
  const zeroIndexed = (year * 12 + (month - 1)) + delta;
  const nextYear = Math.floor(zeroIndexed / 12);
  const nextMonth = ((zeroIndexed % 12) + 12) % 12 + 1;
  return { year: nextYear, month: nextMonth };
}

/**
 * Computes the next occurrence date for dual-calendar recurrence rules.
 * Supports e.g. "1st of every Persian month" or "every Monday in Gregorian".
 */
export function computeNextRecurrence(currentIso: string, rule: RecurrenceRule): string {
  const interval = Math.max(1, rule.interval || 1);

  if (rule.frequency === 'daily') {
    return addDays(currentIso, interval);
  }

  if (rule.frequency === 'weekly') {
    const days = rule.daysOfWeek && rule.daysOfWeek.length > 0 ? [...rule.daysOfWeek].sort((a, b) => a - b) : null;
    if (!days) {
      return addDays(currentIso, 7 * interval);
    }

    // Look for the next matching weekday in the current week first (based on calendar's week start)
    const currentDow = getDayOfWeek(currentIso);
    const weekStartOffset = rule.calendar === 'jalali' ? (currentDow + 1) % 7 : (currentDow + 6) % 7;
    const remainingInWeek = 6 - weekStartOffset;

    for (let d = 1; d <= remainingInWeek; d++) {
      const candidate = addDays(currentIso, d);
      if (days.includes(getDayOfWeek(candidate))) {
        return candidate;
      }
    }

    // Otherwise jump `interval` weeks from start of current week and pick earliest configured weekday in that calendar week
    const startOfCurrentWeek = addDays(currentIso, -weekStartOffset);
    const startOfNextWeek = addDays(startOfCurrentWeek, 7 * interval);
    for (let d = 0; d < 7; d++) {
      const candidate = addDays(startOfNextWeek, d);
      if (days.includes(getDayOfWeek(candidate))) {
        return candidate;
      }
    }
    return addDays(currentIso, 7 * interval);
  }

  if (rule.frequency === 'monthly') {
    if (rule.calendar === 'jalali') {
      const j = toJalali(currentIso);
      const targetDay = rule.dayOfMonth ?? j.jd;
      const next = stepMonth(j.jy, j.jm, interval);
      const maxDay = jalaliMonthLength(next.year, next.month);
      return fromJalali(next.year, next.month, Math.min(targetDay, maxDay));
    } else {
      const g = parseIsoDate(currentIso)!;
      const targetDay = rule.dayOfMonth ?? g.gd;
      const next = stepMonth(g.gy, g.gm, interval);
      const maxDay = gregorianMonthLength(next.year, next.month);
      return toIsoDate(next.year, next.month, Math.min(targetDay, maxDay));
    }
  }

  // Yearly
  if (rule.calendar === 'jalali') {
    const j = toJalali(currentIso);
    const nextYear = j.jy + interval;
    const maxDay = jalaliMonthLength(nextYear, j.jm);
    return fromJalali(nextYear, j.jm, Math.min(rule.dayOfMonth ?? j.jd, maxDay));
  } else {
    const g = parseIsoDate(currentIso)!;
    const nextYear = g.gy + interval;
    const maxDay = gregorianMonthLength(nextYear, g.gm);
    return toIsoDate(nextYear, g.gm, Math.min(rule.dayOfMonth ?? g.gd, maxDay));
  }
}

export function describeRecurrence(rule: RecurrenceRule | null, lang: Language, _persianDigits = false): string {
  if (!rule) return '';
  const calLabel =
    rule.calendar === 'jalali'
      ? lang === 'fa'
        ? 'شمسی'
        : 'Jalali'
      : lang === 'fa'
        ? 'میلادی'
        : 'Gregorian';
  const intervalStr = String(rule.interval);

  if (rule.frequency === 'daily') {
    if (lang === 'fa') {
      return rule.interval === 1 ? 'هر روز' : `هر ${intervalStr} روز`;
    }
    return rule.interval === 1 ? 'Every day' : `Every ${rule.interval} days`;
  }

  if (rule.frequency === 'weekly') {
    const dayNames = (rule.daysOfWeek ?? [])
      .map((d) => (lang === 'fa' ? WEEKDAY_NAMES_FA[d] : WEEKDAY_NAMES_EN[d].slice(0, 3)))
      .join(lang === 'fa' ? '، ' : ', ');
    if (lang === 'fa') {
      const base = rule.interval === 1 ? 'هر هفته' : `هر ${intervalStr} هفته`;
      return dayNames ? `${base} (${dayNames} · ${calLabel})` : `${base} (${calLabel})`;
    }
    const base = rule.interval === 1 ? 'Weekly' : `Every ${rule.interval} wks`;
    return dayNames ? `${base} on ${dayNames} (${calLabel})` : `${base} (${calLabel})`;
  }

  if (rule.frequency === 'monthly') {
    const day = rule.dayOfMonth ?? 1;
    const dayStr = String(day);
    if (lang === 'fa') {
      const base = rule.interval === 1 ? 'ماهانه' : `هر ${intervalStr} ماه`;
      return `${base} · روز ${dayStr} (${calLabel})`;
    }
    const suffix = day === 1 ? 'st' : day === 2 ? 'nd' : day === 3 ? 'rd' : 'th';
    const base = rule.interval === 1 ? 'Monthly' : `Every ${rule.interval} mos`;
    return `${base} · ${day}${suffix} (${calLabel})`;
  }

  if (lang === 'fa') {
    return rule.interval === 1 ? `سالانه (${calLabel})` : `هر ${intervalStr} سال (${calLabel})`;
  }
  return rule.interval === 1 ? `Yearly (${calLabel})` : `Every ${rule.interval} yrs (${calLabel})`;
}
