import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeNextRecurrence,
  formatDualDate,
  formatDualMonthHeader,
  fromJalali,
  getCalendarRange,
  getGregorianMonthGrid,
  getJalaliMonthGrid,
  getWeekGrid,
  isLeapJalaliYear,
  jalaliMonthLength,
  toJalali,
} from './calendar';

test('accurately converts between Jalali and Gregorian including Dec 8, 2026', () => {
  const j = toJalali('2026-12-08');
  assert.deepEqual(j, { jy: 1405, jm: 9, jd: 17 });
  assert.equal(fromJalali(1405, 9, 17), '2026-12-08');
});

test('handles Jalali leap years accurately (1403 leap vs 1404/1405 non-leap)', () => {
  assert.equal(isLeapJalaliYear(1403), true);
  assert.equal(jalaliMonthLength(1403, 12), 30);
  assert.equal(fromJalali(1403, 12, 30), '2025-03-20');

  assert.equal(isLeapJalaliYear(1404), false);
  assert.equal(jalaliMonthLength(1404, 12), 29);
  assert.equal(fromJalali(1404, 12, 29), '2026-03-20');
  // Clamping day 30 of non-leap Esfand to 29
  assert.equal(fromJalali(1404, 12, 30), '2026-03-20');
});

test('formats simultaneous dual dates side-by-side with Latin numerals by default', () => {
  const compact = formatDualDate('2026-12-08');
  assert.equal(compact, '1405/09/17 | Dec 8, 2026');

  const longFa = formatDualDate('2026-12-08', { style: 'long', lang: 'fa' });
  assert.equal(longFa, '17 آذر 1405 | Dec 8, 2026');
});

test('builds dual-calendar month and week grids with accurate start weekdays', () => {
  const jGrid = getJalaliMonthGrid(1405, 9, '2026-12-08');
  assert.equal(jGrid.length, 42);
  assert.equal(jGrid[0].dayOfWeek, 6); // Saturday
  assert.equal(jGrid.some((c) => c.iso === '2026-12-08' && c.isToday), true);

  const gGrid = getGregorianMonthGrid(2026, 12, '2026-12-08');
  assert.equal(gGrid.length, 42);
  assert.equal(gGrid[0].dayOfWeek, 1); // Monday

  const jWeek = getWeekGrid('2026-12-08', 'jalali', '2026-12-08');
  assert.equal(jWeek.length, 7);
  assert.equal(jWeek[0].dayOfWeek, 6); // Saturday
  assert.equal(jWeek[6].dayOfWeek, 5); // Friday

  const gWeek = getWeekGrid('2026-12-08', 'gregorian', '2026-12-08');
  assert.equal(gWeek.length, 7);
  assert.equal(gWeek[0].dayOfWeek, 1); // Monday
  assert.equal(gWeek[6].dayOfWeek, 0); // Sunday
});

test('computes exact Jalali and Gregorian calendar ranges for day, week, and month', () => {
  const jMonth = getCalendarRange('jalali', 'month', '2026-12-08');
  // Azar 1405: 1405/09/01 = 2026-11-22, 1405/09/30 = 2026-12-21
  assert.equal(jMonth.startIso, '2026-11-22');
  assert.equal(jMonth.endIso, '2026-12-21');

  const gMonth = getCalendarRange('gregorian', 'month', '2026-12-08');
  assert.equal(gMonth.startIso, '2026-12-01');
  assert.equal(gMonth.endIso, '2026-12-31');

  const header = formatDualMonthHeader(1405, 9, 'jalali', 'en');
  assert.equal(header.primary, 'Azar 1405');
  assert.equal(header.secondary, 'Nov – Dec 2026');
});

test('computes dual-calendar recurrence rules (1st of Persian month & every Monday Gregorian)', () => {
  // 1st of every Persian month starting on 1405/09/01 (2026-11-22)
  const nextDey = computeNextRecurrence('2026-11-22', {
    calendar: 'jalali',
    frequency: 'monthly',
    interval: 1,
    dayOfMonth: 1,
  });
  assert.deepEqual(toJalali(nextDey), { jy: 1405, jm: 10, jd: 1 });
  assert.equal(nextDey, '2026-12-22');

  // Esfand -> Farvardin rollover across Jalali new year
  const nextFarvardin = computeNextRecurrence('2027-02-20', {
    calendar: 'jalali',
    frequency: 'monthly',
    interval: 1,
    dayOfMonth: 1,
  });
  assert.deepEqual(toJalali(nextFarvardin), { jy: 1406, jm: 1, jd: 1 });
  assert.equal(nextFarvardin, '2027-03-21');

  // Every Monday in Gregorian (2026-12-08 is Tuesday -> next Monday is 2026-12-14)
  const nextMon = computeNextRecurrence('2026-12-08', {
    calendar: 'gregorian',
    frequency: 'weekly',
    interval: 1,
    daysOfWeek: [1],
  });
  assert.equal(nextMon, '2026-12-14');
});
