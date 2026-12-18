import type { ISODate } from './types';

/**
 * Date helpers that treat an ISODate as a pure calendar label.
 *
 * We deliberately never construct a `Date` from a `YYYY-MM-DD` string (that
 * parses as UTC and shifts by a day for anyone west of Greenwich). Instead we
 * convert to a day number and back with plain arithmetic, so every operation
 * is timezone-free.
 */

const MS_PER_DAY = 86_400_000;

export function toISO(d: Date): ISODate {
  const y = d.getFullYear();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Today in the local timezone. The one impure helper, kept at the edge. */
export function todayISO(now: Date = new Date()): ISODate {
  return toISO(now);
}

function parts(iso: ISODate): [number, number, number] {
  const y = Number(iso.slice(0, 4));
  const m = Number(iso.slice(5, 7));
  const d = Number(iso.slice(8, 10));
  return [y, m, d];
}

/** Days since the Unix epoch. Stable, timezone-independent. */
export function dayNumber(iso: ISODate): number {
  const [y, m, d] = parts(iso);
  return Math.round(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

export function fromDayNumber(n: number): ISODate {
  const d = new Date(n * MS_PER_DAY);
  const y = d.getUTCFullYear();
  const m = `${d.getUTCMonth() + 1}`.padStart(2, '0');
  const day = `${d.getUTCDate()}`.padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(iso: ISODate, n: number): ISODate {
  return fromDayNumber(dayNumber(iso) + n);
}

/** `b - a` in whole days. Negative when `b` is before `a`. */
export function diffDays(a: ISODate, b: ISODate): number {
  return dayNumber(b) - dayNumber(a);
}

export function compareDates(a: ISODate, b: ISODate): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export function minDate(a: ISODate, b: ISODate): ISODate {
  return a <= b ? a : b;
}

export function maxDate(a: ISODate, b: ISODate): ISODate {
  return a >= b ? a : b;
}

export function isValidISO(s: unknown): s is ISODate {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = parts(s);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  return fromDayNumber(dayNumber(s)) === s;
}

/** 0 = Sunday .. 6 = Saturday. */
export function weekday(iso: ISODate): number {
  return ((dayNumber(iso) % 7) + 11) % 7;
}

export function startOfMonth(iso: ISODate): ISODate {
  return `${iso.slice(0, 7)}-01`;
}

export function daysInMonth(iso: ISODate): number {
  const [y, m] = parts(iso);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function addMonths(iso: ISODate, n: number): ISODate {
  const [y, m, d] = parts(iso);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = total % 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  const nd = Math.min(d, last);
  return `${ny}-${`${nm + 1}`.padStart(2, '0')}-${`${nd}`.padStart(2, '0')}`;
}

/** Nominative month names, for headings: «Декабрь 2026». */
const MONTHS = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

/** Genitive month names, for dates: «15 декабря». */
const MONTHS_GEN = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

const MONTHS_SHORT = [
  'янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек',
];

/** Short weekday names, Sunday first (matches `weekday()`). */
export const WEEKDAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

export function monthName(iso: ISODate, short = false): string {
  const i = Number(iso.slice(5, 7)) - 1;
  return short ? MONTHS_SHORT[i] : MONTHS[i];
}

/** «28 дек» — compact, for charts and dense rows. */
export function formatShort(iso: ISODate): string {
  return `${Number(iso.slice(8, 10))} ${MONTHS_SHORT[Number(iso.slice(5, 7)) - 1]}`;
}

/** «28 декабря» — for sentences. */
export function formatLong(iso: ISODate): string {
  return `${Number(iso.slice(8, 10))} ${MONTHS_GEN[Number(iso.slice(5, 7)) - 1]}`;
}

/**
 * Russian plural form: `plural(5, ['день', 'дня', 'дней'])` → «дней».
 * Russian has three forms keyed on the last one or two digits, so the
 * English "add an s" rule produces wrong text for most numbers.
 */
export function plural(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(Math.trunc(n));
  const mod100 = abs % 100;
  const mod10 = abs % 10;
  if (mod100 >= 11 && mod100 <= 14) return forms[2];
  if (mod10 === 1) return forms[0];
  if (mod10 >= 2 && mod10 <= 4) return forms[1];
  return forms[2];
}

export const DAY_FORMS: [string, string, string] = ['день', 'дня', 'дней'];

/** «12 дней» */
export function daysWord(n: number): string {
  return `${n} ${plural(n, DAY_FORMS)}`;
}

/** «через 4 дня» / «3 дня назад» / «сегодня». */
export function relativeDays(from: ISODate, to: ISODate): string {
  const d = diffDays(from, to);
  if (d === 0) return 'сегодня';
  if (d === 1) return 'завтра';
  if (d === -1) return 'вчера';
  return d > 0 ? `через ${daysWord(d)}` : `${daysWord(-d)} назад`;
}

/** Inclusive range of dates. */
export function rangeDates(start: ISODate, end: ISODate): ISODate[] {
  const out: ISODate[] = [];
  const n = diffDays(start, end);
  for (let i = 0; i <= n; i++) out.push(addDays(start, i));
  return out;
}
