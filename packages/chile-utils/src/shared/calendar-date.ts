/**
 * Calendar-date helpers shared by the date-based modules.
 *
 * The library never depends on the host time zone. Dates are exchanged as ISO calendar
 * strings (`YYYY-MM-DD`) and, when a `Date` is given, it is read in UTC
 * (`getUTCFullYear`, `getUTCMonth`, `getUTCDate`). Internally a day is an integer count of
 * days since 1970-01-01 ("epoch day"), which makes arithmetic exact and allocation-free.
 */

/** ISO 8601 calendar date, e.g. `"2025-09-18"`. */
export type CalendarDate = `${number}-${number}-${number}`;

/** Anything accepted where a date is expected. A `Date` is read in UTC. */
export type DateInput = CalendarDate | Date;

const MS_PER_DAY = 86_400_000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** @internal */
export interface YMD {
  readonly year: number;
  /** 1-12 */
  readonly month: number;
  /** 1-31 */
  readonly day: number;
}

/** @internal */
export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** @internal */
export function daysInMonth(year: number, month: number): number {
  return [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] ?? 0;
}

/** @internal Epoch day for a proleptic Gregorian date. */
export function toEpochDay(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

/** @internal */
export function fromEpochDay(epochDay: number): YMD {
  const d = new Date(epochDay * MS_PER_DAY);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/** @internal 0 = Sunday ... 6 = Saturday. 1970-01-01 was a Thursday. */
export function dayOfWeek(epochDay: number): number {
  return (((epochDay + 4) % 7) + 7) % 7;
}

/** @internal */
export function formatCalendarDate(year: number, month: number, day: number): CalendarDate {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}` as CalendarDate;
}

/** @internal */
export function epochDayToCalendarDate(epochDay: number): CalendarDate {
  const { year, month, day } = fromEpochDay(epochDay);
  return formatCalendarDate(year, month, day);
}

/**
 * Converts a {@link DateInput} into an epoch day.
 *
 * @throws {RangeError} when the string is not a real `YYYY-MM-DD` date or the `Date` is invalid.
 * @internal
 */
export function toEpochDayFromInput(input: DateInput): number {
  if (input instanceof Date) {
    const time = input.getTime();
    if (Number.isNaN(time)) throw new RangeError('Invalid Date');
    return toEpochDay(input.getUTCFullYear(), input.getUTCMonth() + 1, input.getUTCDate());
  }
  // Runtime guard for JavaScript callers: the type only admits strings here.
  if (typeof (input as unknown) !== 'string') {
    throw new RangeError('Expected a YYYY-MM-DD string or a Date');
  }
  const match = ISO_DATE.exec(input);
  if (match === null) {
    throw new RangeError(`Invalid calendar date "${input}", expected YYYY-MM-DD`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    throw new RangeError(`Invalid calendar date "${input}"`);
  }
  return toEpochDay(year, month, day);
}

/** True when `value` is a real `YYYY-MM-DD` calendar date (e.g. rejects `2025-02-30`). */
export function isCalendarDate(value: unknown): value is CalendarDate {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE.exec(value);
  if (match === null) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

let santiagoFormatter: Intl.DateTimeFormat | undefined;

/**
 * The calendar date in Chile's official time zone (`America/Santiago`, daylight saving
 * included) at instant `now`. Requires an `Intl` with time-zone data, available in every
 * browser and in Node's default (full-ICU) build.
 *
 * @example todayInChile(new Date('2025-06-21T02:42:00Z')) // '2025-06-20'
 */
export function todayInChile(now: Date = new Date()): CalendarDate {
  if (Number.isNaN(now.getTime())) throw new RangeError('Invalid Date');
  santiagoFormatter ??= new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = santiagoFormatter.formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes): number =>
    Number(parts.find((part) => part.type === type)?.value);
  return formatCalendarDate(get('year'), get('month'), get('day'));
}
