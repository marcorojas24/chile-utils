import type { FeriadoScope, FeriadoType } from './types.js';
import type { CalendarDate } from '../shared/calendar-date.js';

/**
 * Holidays that cannot be computed from a rule: election days, plebiscites and one-off
 * holidays declared by a specific law. Each entry must cite its norm and be checked against
 * an official source (see FERIADOS-SOURCES.md) before it is added.
 *
 * @internal
 */
export interface FeriadoExtraordinario {
  readonly date: CalendarDate;
  readonly name: string;
  readonly type: FeriadoType;
  readonly irrenunciable: boolean;
  readonly scope: FeriadoScope;
  readonly territories: readonly string[];
  readonly law: string;
}

const ELECCION = {
  type: 'civil',
  // Election and plebiscite days are "feriado legal" (Ley 18.700, art. 169). They are
  // mandatory rest only for commerce workers in malls/strip centers under one legal entity
  // (Código del Trabajo art. 38 N°7, Ley 19.973 art. 3), not for commerce in general.
  irrenunciable: false,
  law: 'Ley 18.700, art. 169',
} as const;

/** @internal Sorted by date. Sources for every entry: FERIADOS-SOURCES.md. */
export const EXTRAORDINARIOS: readonly FeriadoExtraordinario[] = [
  {
    ...ELECCION,
    date: '2024-06-09',
    name: 'Elecciones primarias de alcaldes y gobernadores regionales',
    // DT ORD. N°348 (04-06-2024): primaries for governor in Coquimbo and Aysén, plus mayoral
    // primaries in 60 comunas (comuna list pending, see FERIADOS-SOURCES.md).
    scope: 'regional',
    territories: ['04', '11'],
  },
  {
    ...ELECCION,
    date: '2024-10-27',
    name: 'Elecciones municipales y regionales',
    // Ley 21.693: two-day election; DT ORD. N°656/24: Saturday 26 is a working day,
    // Sunday 27 is the legal holiday.
    law: 'Ley 18.700, art. 169; Ley 21.693',
    scope: 'nacional',
    territories: [],
  },
  {
    ...ELECCION,
    date: '2024-11-24',
    name: 'Segunda vuelta de gobernadores regionales',
    // DT news 21-11-2024: 11 regions with a runoff.
    scope: 'regional',
    territories: ['15', '02', '03', '04', '05', '13', '06', '07', '08', '09', '10'],
  },
  {
    ...ELECCION,
    date: '2025-06-29',
    name: 'Elecciones primarias presidenciales',
    scope: 'nacional',
    territories: [],
  },
  {
    ...ELECCION,
    date: '2025-11-16',
    name: 'Elecciones presidenciales y parlamentarias',
    scope: 'nacional',
    territories: [],
  },
  {
    ...ELECCION,
    date: '2025-12-14',
    name: 'Segunda votación presidencial',
    scope: 'nacional',
    territories: [],
  },
];
