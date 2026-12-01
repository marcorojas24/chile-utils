/**
 * Chilean public holidays ("feriados") and business days ("días hábiles").
 *
 * Time-zone independent: dates are calendar dates (`YYYY-MM-DD`); a `Date` argument is
 * read in UTC (`getUTCFullYear`/`getUTCMonth`/`getUTCDate`). To pass "today in Chile",
 * build the string in the `America/Santiago` zone yourself, e.g.
 * `new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date())`.
 *
 * @packageDocumentation
 */
export {
  addDiasHabiles,
  getFeriados,
  getFeriadosOn,
  isDiaHabil,
  isFeriado,
  FERIADOS_MAX_YEAR,
  FERIADOS_MIN_YEAR,
} from './feriados.js';
export type {
  DiaHabilOptions,
  Feriado,
  FeriadoScope,
  FeriadoType,
  FeriadosOptions,
} from './types.js';
export { isCalendarDate, todayInChile } from '../shared/calendar-date.js';
export type { CalendarDate, DateInput } from '../shared/calendar-date.js';
