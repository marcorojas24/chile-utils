import {
  dayOfWeek,
  epochDayToCalendarDate,
  toEpochDayFromInput,
  type CalendarDate,
  type DateInput,
} from '../shared/calendar-date.js';
import { EXTRAORDINARIOS } from './extraordinarios.js';
import { RULES } from './rules.js';
import type { DiaHabilOptions, Feriado, FeriadosOptions } from './types.js';

/**
 * Years supported by the feriados module.
 *
 * The lower bound is the first year whose extraordinary holidays (elections, one-off laws)
 * have been verified against official sources; extending it backwards is a non-breaking
 * change. The upper bound is a sanity limit: future years are computed from the rules in
 * force today and a later law may change them.
 */
export const FERIADOS_MIN_YEAR = 2024;
export const FERIADOS_MAX_YEAR = 2099;

/** Hard cap on the number of days `addDiasHabiles` may scan (about 40 years). */
const MAX_SCAN_DAYS = 15_000;

interface YearIndex {
  readonly feriados: readonly Feriado[];
  /** Filtered views keyed by territory ('' = national only), built lazily. */
  readonly views: Map<string, readonly Feriado[]>;
  /** epoch day → holidays observed that day */
  readonly byDay: ReadonlyMap<number, readonly Feriado[]>;
}

const cache = new Map<number, YearIndex>();

function assertYear(year: number): void {
  if (!Number.isInteger(year) || year < FERIADOS_MIN_YEAR || year > FERIADOS_MAX_YEAR) {
    throw new RangeError(
      `Year must be an integer between ${FERIADOS_MIN_YEAR} and ${FERIADOS_MAX_YEAR}, received ${String(year)}`,
    );
  }
}

function buildYear(year: number): YearIndex {
  const entries: { day: number; feriado: Feriado }[] = [];
  for (const rule of RULES) {
    if (year < rule.since) continue;
    const hit = rule.resolve(year);
    if (hit === undefined) continue;
    const base = {
      date: epochDayToCalendarDate(hit.day),
      name: rule.name,
      type: rule.type,
      irrenunciable: rule.irrenunciable,
      scope: rule.scope,
      territories: Object.freeze([...rule.territories]),
      law: rule.law,
    };
    const feriado: Feriado =
      hit.movedFrom === undefined
        ? base
        : { ...base, movedFrom: epochDayToCalendarDate(hit.movedFrom) };
    entries.push({ day: hit.day, feriado: Object.freeze(feriado) });
  }
  for (const extra of EXTRAORDINARIOS) {
    const day = toEpochDayFromInput(extra.date);
    if (Number(extra.date.slice(0, 4)) !== year) continue;
    entries.push({
      day,
      feriado: Object.freeze({ ...extra, territories: Object.freeze([...extra.territories]) }),
    });
  }
  entries.sort((a, b) => a.day - b.day);

  const byDay = new Map<number, Feriado[]>();
  for (const { day, feriado } of entries) {
    const list = byDay.get(day);
    if (list === undefined) byDay.set(day, [feriado]);
    else list.push(feriado);
  }
  return { feriados: Object.freeze(entries.map((e) => e.feriado)), views: new Map(), byDay };
}

function yearIndex(year: number): YearIndex {
  assertYear(year);
  let index = cache.get(year);
  if (index === undefined) {
    index = buildYear(year);
    cache.set(year, index);
  }
  return index;
}

function appliesTo(feriado: Feriado, options: FeriadosOptions): boolean {
  if (feriado.scope === 'nacional' || options.allTerritories === true) return true;
  const territory = options.territory;
  if (territory === undefined) return false;
  // A comuna (5 digits) inherits its region's holidays: CUT comuna codes start with the region code.
  return feriado.territories.some(
    (t) => territory === t || (t.length === 2 && territory.startsWith(t)),
  );
}

function assertTerritory(options: FeriadosOptions): void {
  const t = options.territory;
  if (t !== undefined && !/^(\d{2}|\d{5})$/.test(t)) {
    throw new RangeError(
      `territory must be a 2-digit region or 5-digit comuna CUT code, received "${t}"`,
    );
  }
}

/**
 * Every holiday of `year`, sorted by date. National holidays are always included; pass
 * `territory` (region or comuna CUT code) to add the regional/comunal ones that apply there.
 *
 * @throws {RangeError} for years outside {@link FERIADOS_MIN_YEAR}..{@link FERIADOS_MAX_YEAR}
 *   or an invalid territory code.
 * @example getFeriados(2025).map((f) => f.date)
 */
export function getFeriados(year: number, options: FeriadosOptions = {}): readonly Feriado[] {
  assertTerritory(options);
  const index = yearIndex(year);
  if (options.allTerritories === true) return index.feriados;
  const key = options.territory ?? '';
  let view = index.views.get(key);
  if (view === undefined) {
    view = Object.freeze(index.feriados.filter((f) => appliesTo(f, options)));
    index.views.set(key, view);
  }
  return view;
}

function feriadosOn(day: number, options: FeriadosOptions): readonly Feriado[] {
  const year = Number(epochDayToCalendarDate(day).slice(0, 4));
  return (yearIndex(year).byDay.get(day) ?? []).filter((f) => appliesTo(f, options));
}

/**
 * Holidays observed on `date` (usually zero or one).
 * @param date `YYYY-MM-DD` or a `Date` read in UTC.
 */
export function getFeriadosOn(date: DateInput, options: FeriadosOptions = {}): readonly Feriado[] {
  assertTerritory(options);
  return feriadosOn(toEpochDayFromInput(date), options);
}

/** `true` when `date` is a public holiday (Sundays are not holidays by themselves). */
export function isFeriado(date: DateInput, options: FeriadosOptions = {}): boolean {
  return getFeriadosOn(date, options).length > 0;
}

function isBusinessDay(day: number, options: DiaHabilOptions): boolean {
  const dow = dayOfWeek(day);
  if (dow === 0) return false;
  if (dow === 6 && options.saturdayIsBusinessDay !== true) return false;
  return feriadosOn(day, options).length === 0;
}

/**
 * `true` for Monday–Friday (optionally Saturday) days that are not holidays.
 * @param date `YYYY-MM-DD` or a `Date` read in UTC.
 */
export function isDiaHabil(date: DateInput, options: DiaHabilOptions = {}): boolean {
  assertTerritory(options);
  return isBusinessDay(toEpochDayFromInput(date), options);
}

/**
 * Adds `n` business days to `date`. Negative `n` goes backwards; `0` returns `date`
 * unchanged even if it is not a business day. The start date itself is never counted.
 *
 * @example addDiasHabiles('2025-09-17', 1) // '2025-09-22' (18 and 19 are holidays, then a weekend)
 * @throws {RangeError} for a non-integer `n` or when the result leaves the supported years.
 */
export function addDiasHabiles(
  date: DateInput,
  n: number,
  options: DiaHabilOptions = {},
): CalendarDate {
  if (!Number.isSafeInteger(n)) throw new RangeError(`n must be an integer, received ${String(n)}`);
  assertTerritory(options);
  let day = toEpochDayFromInput(date);
  const step = n < 0 ? -1 : 1;
  let remaining = Math.abs(n);
  let scanned = 0;
  while (remaining > 0) {
    day += step;
    if (++scanned > MAX_SCAN_DAYS) throw new RangeError('n is too large');
    if (isBusinessDay(day, options)) remaining--;
  }
  return epochDayToCalendarDate(day);
}
