import type { CalendarDate } from '../shared/calendar-date.js';

export type FeriadoType = 'civil' | 'religioso';

/**
 * Territorial reach of a holiday.
 * - `nacional`: the whole country.
 * - `regional`: every comuna of the listed regions.
 * - `comunal`: only the listed comunas.
 */
export type FeriadoScope = 'nacional' | 'regional' | 'comunal';

export interface Feriado {
  /** Day the holiday is observed (after any move required by law). */
  readonly date: CalendarDate;
  readonly name: string;
  readonly type: FeriadoType;
  /**
   * Mandatory rest for commerce workers ("feriado irrenunciable", Ley 19.973 and
   * Ley 20.629), with the exceptions those laws list.
   */
  readonly irrenunciable: boolean;
  readonly scope: FeriadoScope;
  /** CUT codes (region: 2 digits, comuna: 5 digits). Empty for national holidays. */
  readonly territories: readonly string[];
  /** Legal basis, e.g. `"Ley 2.977; Ley 19.973"`. */
  readonly law: string;
  /** Present only when the law moved the holiday away from its nominal date. */
  readonly movedFrom?: CalendarDate;
}

export interface FeriadosOptions {
  /**
   * CUT code of a region (`"15"`) or comuna (`"16101"`). National holidays are always
   * returned; regional and comunal holidays are added when they apply to this territory.
   * A comuna inherits the holidays of its region.
   */
  readonly territory?: string;
  /** Return every regional and comunal holiday regardless of territory. @default false */
  readonly allTerritories?: boolean;
}

export interface DiaHabilOptions extends FeriadosOptions {
  /**
   * Treat Saturdays as business days (e.g. "días hábiles" under some procedural rules
   * where only Sundays and holidays are excluded). @default false
   */
  readonly saturdayIsBusinessDay?: boolean;
}
