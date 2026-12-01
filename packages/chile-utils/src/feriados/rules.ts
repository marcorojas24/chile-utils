/**
 * Rules for Chilean public holidays ("feriados legales").
 *
 * Every rule cites the norm that supports it. Sources used to compile and verify them:
 * - Dirección del Trabajo, Dictamen ORD. N° 594/23 (29-08-2024), list of legal holidays.
 * - Biblioteca del Congreso Nacional (bcn.cl/leychile), text of each law.
 * See `packages/chile-utils/FERIADOS-SOURCES.md` for the verification log.
 */
import { dayOfWeek, toEpochDay } from '../shared/calendar-date.js';
import { easterSunday } from './easter.js';
import { juneSolsticeDay } from './solstice.js';
import type { FeriadoScope, FeriadoType } from './types.js';

/** @internal A holiday produced by a rule for a given year, before formatting. */
export interface RuleHit {
  readonly day: number;
  readonly movedFrom?: number;
}

/** @internal */
export interface FeriadoRule {
  readonly name: string;
  readonly type: FeriadoType;
  readonly irrenunciable: boolean;
  readonly scope: FeriadoScope;
  readonly territories: readonly string[];
  readonly law: string;
  /** First year the rule applies (inclusive). */
  readonly since: number;
  /** Returns the observed day for `year`, or `undefined` when it does not apply that year. */
  readonly resolve: (year: number) => RuleHit | undefined;
}

const SUNDAY = 0;
const MONDAY = 1;
const TUESDAY = 2;
const WEDNESDAY = 3;
const THURSDAY = 4;
const FRIDAY = 5;
const SATURDAY = 6;

const fixed =
  (month: number, day: number) =>
  (year: number): RuleHit => ({ day: toEpochDay(year, month, day) });

/**
 * Ley 19.668 (D.O. 10-03-2000): the holiday moves "a los días lunes de la semana en que
 * ocurren, en caso de corresponder a día martes, miércoles o jueves, o a los días lunes de
 * la semana siguiente, en caso de corresponder a día viernes".
 */
const movedToMonday =
  (month: number, day: number) =>
  (year: number): RuleHit => {
    const nominal = toEpochDay(year, month, day);
    const dow = dayOfWeek(nominal);
    if (dow === TUESDAY || dow === WEDNESDAY || dow === THURSDAY) {
      return { day: nominal - (dow - MONDAY), movedFrom: nominal };
    }
    if (dow === FRIDAY) return { day: nominal + 3, movedFrom: nominal };
    return { day: nominal };
  };

const national = { scope: 'nacional', territories: [] } as const satisfies Pick<
  FeriadoRule,
  'scope' | 'territories'
>;

/** Ordered by date within the year. */
export const RULES: readonly FeriadoRule[] = [
  {
    name: 'Año Nuevo',
    type: 'civil',
    irrenunciable: true,
    ...national,
    // Ley 2.977 (1915) establishes it; Ley 19.973 (D.O. 10-09-2004) makes it irrenunciable.
    law: 'Ley 2.977; Ley 19.973',
    since: 1915,
    resolve: fixed(1, 1),
  },
  {
    name: 'Feriado adicional de Año Nuevo',
    type: 'civil',
    irrenunciable: false,
    ...national,
    // Ley 20.983 (D.O. 30-12-2016): 2 de enero is a holiday when 1 de enero is a Sunday.
    law: 'Ley 20.983',
    since: 2017,
    resolve: (year) => {
      const jan2 = toEpochDay(year, 1, 2);
      return dayOfWeek(jan2) === MONDAY ? { day: jan2 } : undefined;
    },
  },
  {
    name: 'Viernes Santo',
    type: 'religioso',
    irrenunciable: false,
    ...national,
    // Ley 2.977: "los viernes y sábados de la Semana Santa".
    law: 'Ley 2.977',
    since: 1915,
    resolve: (year) => ({ day: easterSunday(year) - 2 }),
  },
  {
    name: 'Sábado Santo',
    type: 'religioso',
    irrenunciable: false,
    ...national,
    // Ley 2.977: "los viernes y sábados de la Semana Santa".
    law: 'Ley 2.977',
    since: 1915,
    resolve: (year) => ({ day: easterSunday(year) - 1 }),
  },
  {
    name: 'Día Nacional del Trabajo',
    type: 'civil',
    irrenunciable: true,
    ...national,
    // Código del Trabajo (DFL 1 de 2003); irrenunciable per Ley 19.973.
    law: 'Código del Trabajo; Ley 19.973',
    since: 1931,
    resolve: fixed(5, 1),
  },
  {
    name: 'Día de las Glorias Navales',
    type: 'civil',
    irrenunciable: false,
    ...national,
    // Ley 2.977.
    law: 'Ley 2.977',
    since: 1915,
    resolve: fixed(5, 21),
  },
  {
    name: 'Día Nacional de los Pueblos Indígenas',
    type: 'civil',
    irrenunciable: false,
    ...national,
    // Ley 21.357 (D.O. 19-06-2021): "el día del solsticio de invierno de cada año".
    law: 'Ley 21.357',
    since: 2021,
    resolve: (year) => ({ day: juneSolsticeDay(year) }),
  },
  {
    name: 'Asalto y Toma del Morro de Arica',
    type: 'civil',
    irrenunciable: false,
    scope: 'regional',
    territories: ['15'],
    // Ley 20.663 (D.O. 30-04-2013): 7 de junio, Región de Arica y Parinacota.
    law: 'Ley 20.663',
    since: 2013,
    resolve: fixed(6, 7),
  },
  {
    name: 'San Pedro y San Pablo',
    type: 'religioso',
    irrenunciable: false,
    ...national,
    // Ley 18.432 (D.O. 17-09-1985) declares it; Ley 19.668 moves it to a Monday.
    law: 'Ley 18.432; Ley 19.668',
    since: 2000,
    resolve: movedToMonday(6, 29),
  },
  {
    name: 'Día de la Virgen del Carmen',
    type: 'religioso',
    irrenunciable: false,
    ...national,
    // Ley 20.148 (D.O. 06-01-2007): "el día 16 de julio de cada año".
    law: 'Ley 20.148',
    since: 2007,
    resolve: fixed(7, 16),
  },
  {
    name: 'Asunción de la Virgen',
    type: 'religioso',
    irrenunciable: false,
    ...national,
    // Ley 2.977.
    law: 'Ley 2.977',
    since: 1915,
    resolve: fixed(8, 15),
  },
  {
    name: 'Nacimiento del Prócer de la Independencia',
    type: 'civil',
    irrenunciable: false,
    scope: 'comunal',
    territories: ['16101', '16103'], // Chillán, Chillán Viejo
    // Ley 20.768 (2014): 20 de agosto, comunas de Chillán y Chillán Viejo.
    law: 'Ley 20.768',
    since: 2014,
    resolve: fixed(8, 20),
  },
  {
    name: 'Fiestas Patrias (feriado adicional)',
    type: 'civil',
    irrenunciable: false,
    ...national,
    // Ley 20.215 (D.O. 14-09-2007): lunes 17 when 18-19 fall on Tuesday-Wednesday.
    // Ley 20.983 (D.O. 30-12-2016): viernes 17 when 18-19 fall on Saturday-Sunday.
    law: 'Ley 20.215; Ley 20.983',
    since: 2007,
    resolve: (year) => {
      const sep17 = toEpochDay(year, 9, 17);
      const dow = dayOfWeek(sep17);
      if (dow === MONDAY) return { day: sep17 };
      if (dow === FRIDAY && year >= 2017) return { day: sep17 };
      return undefined;
    },
  },
  {
    name: 'Independencia Nacional',
    type: 'civil',
    irrenunciable: true,
    ...national,
    // Ley 2.977; irrenunciable per Ley 19.973.
    law: 'Ley 2.977; Ley 19.973',
    since: 1915,
    resolve: fixed(9, 18),
  },
  {
    name: 'Día de las Glorias del Ejército',
    type: 'civil',
    irrenunciable: true,
    ...national,
    // Ley 2.977; irrenunciable per Ley 20.629 (D.O. 14-09-2012).
    law: 'Ley 2.977; Ley 20.629',
    since: 1915,
    resolve: fixed(9, 19),
  },
  {
    name: 'Fiestas Patrias (feriado adicional)',
    type: 'civil',
    irrenunciable: false,
    ...national,
    // Ley 20.215 (D.O. 14-09-2007): viernes 20 when 18-19 fall on Wednesday-Thursday.
    law: 'Ley 20.215',
    since: 2007,
    resolve: (year) => {
      const sep20 = toEpochDay(year, 9, 20);
      return dayOfWeek(sep20) === FRIDAY ? { day: sep20 } : undefined;
    },
  },
  {
    name: 'Encuentro de Dos Mundos',
    type: 'civil',
    irrenunciable: false,
    ...national,
    // Ley 3.810 (1921) declares 12 de octubre; Ley 19.668 moves it to a Monday.
    law: 'Ley 3.810; Ley 19.668',
    since: 2000,
    resolve: movedToMonday(10, 12),
  },
  {
    name: 'Día Nacional de las Iglesias Evangélicas y Protestantes',
    type: 'religioso',
    irrenunciable: false,
    ...national,
    // Ley 20.299 (2008), art. 2: moves to the Friday of the same week when 31 de octubre is
    // a Wednesday, and "al día viernes de la semana inmediatamente anterior en caso de
    // corresponder dicha fecha a día martes".
    law: 'Ley 20.299',
    since: 2008,
    resolve: (year) => {
      const oct31 = toEpochDay(year, 10, 31);
      const dow = dayOfWeek(oct31);
      if (dow === TUESDAY) return { day: oct31 - 4, movedFrom: oct31 };
      if (dow === WEDNESDAY) return { day: oct31 + 2, movedFrom: oct31 };
      return { day: oct31 };
    },
  },
  {
    name: 'Día de Todos los Santos',
    type: 'religioso',
    irrenunciable: false,
    ...national,
    // Ley 2.977.
    law: 'Ley 2.977',
    since: 1915,
    resolve: fixed(11, 1),
  },
  {
    name: 'Inmaculada Concepción',
    type: 'religioso',
    irrenunciable: false,
    ...national,
    // Ley 2.977.
    law: 'Ley 2.977',
    since: 1915,
    resolve: fixed(12, 8),
  },
  {
    name: 'Navidad',
    type: 'religioso',
    irrenunciable: true,
    ...national,
    // Ley 2.977; irrenunciable per Ley 19.973.
    law: 'Ley 2.977; Ley 19.973',
    since: 1915,
    resolve: fixed(12, 25),
  },
];

/** @internal Exported for tests. */
export const WEEKDAY = { SUNDAY, MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY } as const;
