import { describe, expect, it } from 'vitest';
import {
  addDiasHabiles,
  getFeriados,
  getFeriadosOn,
  isDiaHabil,
  isFeriado,
  FERIADOS_MAX_YEAR,
  FERIADOS_MIN_YEAR,
} from '../src/feriados/index.js';
import { easterSunday } from '../src/feriados/easter.js';
import { minutesFromLocalMidnight } from '../src/feriados/solstice.js';
import { RULES } from '../src/feriados/rules.js';
import {
  epochDayToCalendarDate,
  toEpochDayFromInput,
  dayOfWeek,
} from '../src/shared/calendar-date.js';
import { FERIADOS_NACIONALES } from './fixtures/feriados-nacionales.js';

describe('official national calendars', () => {
  it.each(Object.keys(FERIADOS_NACIONALES).map(Number))(
    '%i matches the official calendar exactly',
    (year) => {
      const expected = [...new Set((FERIADOS_NACIONALES[year] ?? []).map(([date]) => date))];
      const actual = [...new Set(getFeriados(year).map((f) => f.date))];
      expect(actual).toEqual(expected);
    },
  );
});

describe('getFeriados', () => {
  it('returns frozen, date-sorted entries with legal metadata', () => {
    const list = getFeriados(2025);
    expect(Object.isFrozen(list)).toBe(true);
    expect(list.every((f) => Object.isFrozen(f) && f.law.length > 0)).toBe(true);
    expect([...list].map((f) => f.date)).toEqual([...list].map((f) => f.date).sort());
    expect(getFeriados(2025)).toBe(getFeriados(2025)); // memoized
  });

  it('marks irrenunciables (Ley 19.973 art. 2 and its amendments)', () => {
    const irr = getFeriados(2026)
      .filter((f) => f.irrenunciable)
      .map((f) => f.date);
    expect(irr).toEqual(['2026-01-01', '2026-05-01', '2026-09-18', '2026-09-19', '2026-12-25']);
  });

  it('adds regional and comunal holidays only where they apply', () => {
    const dates = (territory?: string) =>
      getFeriados(2026, territory === undefined ? {} : { territory }).map((f) => f.date);
    expect(dates()).not.toContain('2026-06-07');
    expect(dates('15')).toContain('2026-06-07'); // Región de Arica y Parinacota
    expect(dates('15101')).toContain('2026-06-07'); // comuna de Arica inherits its region
    expect(dates('16101')).toContain('2026-08-20'); // Chillán
    expect(dates('16103')).toContain('2026-08-20'); // Chillán Viejo
    expect(dates('16')).not.toContain('2026-08-20'); // not the whole Ñuble region
    expect(dates('13101')).not.toContain('2026-08-20');
    const all = getFeriados(2026, { allTerritories: true }).map((f) => f.date);
    expect(all).toEqual(expect.arrayContaining(['2026-06-07', '2026-08-20']));
  });

  it('includes the 2024 regional runoff only in its 11 regions', () => {
    expect(isFeriado('2024-11-24', { territory: '13' })).toBe(true);
    expect(isFeriado('2024-11-24', { territory: '13101' })).toBe(true);
    expect(isFeriado('2024-11-24', { territory: '12' })).toBe(false);
    expect(isFeriado('2024-11-24')).toBe(false);
  });

  it('validates year and territory', () => {
    expect(() => getFeriados(FERIADOS_MIN_YEAR - 1)).toThrow(RangeError);
    expect(() => getFeriados(FERIADOS_MAX_YEAR + 1)).toThrow(RangeError);
    expect(() => getFeriados(2025.5)).toThrow(RangeError);
    expect(() => getFeriados(2025, { territory: '1' })).toThrow(RangeError);
    expect(() => getFeriados(2025, { territory: 'RM' })).toThrow(RangeError);
  });

  it('every year in range produces a sane calendar', () => {
    for (let year = FERIADOS_MIN_YEAR; year <= FERIADOS_MAX_YEAR; year++) {
      const list = getFeriados(year);
      expect(list.length).toBeGreaterThanOrEqual(16);
      expect(list.every((f) => f.date.startsWith(String(year)))).toBe(true);
    }
  });
});

describe('moving rules', () => {
  const find = (year: number, name: string) => getFeriados(year).find((f) => f.name === name);

  it('Ley 19.668: Tue/Wed/Thu → Monday of the same week, Friday → next Monday', () => {
    // 29 June: 2027 Tue → 28; 2028 Thu → 26; 2029 Fri → 2 July; 2025 Sun stays; 2024 Sat stays
    expect(find(2027, 'San Pedro y San Pablo')).toMatchObject({
      date: '2027-06-28',
      movedFrom: '2027-06-29',
    });
    expect(find(2028, 'San Pedro y San Pablo')).toMatchObject({
      date: '2028-06-26',
      movedFrom: '2028-06-29',
    });
    expect(find(2029, 'San Pedro y San Pablo')).toMatchObject({
      date: '2029-07-02',
      movedFrom: '2029-06-29',
    });
    expect(find(2025, 'San Pedro y San Pablo')).not.toHaveProperty('movedFrom');
    // 12 October 2028 Thu → 9; 2029 Fri → 15; 2033 Wed → 10
    expect(find(2028, 'Encuentro de Dos Mundos')?.date).toBe('2028-10-09');
    expect(find(2029, 'Encuentro de Dos Mundos')?.date).toBe('2029-10-15');
    expect(find(2033, 'Encuentro de Dos Mundos')?.date).toBe('2033-10-10');
  });

  it('every moved holiday lands on a Monday (Ley 19.668) or a Friday (Ley 20.299)', () => {
    for (let year = FERIADOS_MIN_YEAR; year <= FERIADOS_MAX_YEAR; year++) {
      for (const f of getFeriados(year)) {
        if (f.movedFrom === undefined) continue;
        const dow = dayOfWeek(toEpochDayFromInput(f.date));
        expect(f.name.startsWith('Día Nacional de las Iglesias') ? 5 : 1).toBe(dow);
      }
    }
  });

  it('Ley 20.299: 31 Oct on Tuesday → previous Friday, Wednesday → Friday of that week', () => {
    const iglesias = 'Día Nacional de las Iglesias Evangélicas y Protestantes';
    expect(find(2028, iglesias)).toMatchObject({ date: '2028-10-27', movedFrom: '2028-10-31' }); // Tue
    expect(find(2029, iglesias)).toMatchObject({ date: '2029-11-02', movedFrom: '2029-10-31' }); // Wed
    expect(find(2030, iglesias)?.date).toBe('2030-10-31'); // Thu
  });

  it('Ley 20.983: 2 Jan when 1 Jan is Sunday; Friday 17 Sep when 18-19 are Sat-Sun', () => {
    expect(isFeriado('2034-01-02')).toBe(true); // 2034-01-01 is Sunday
    expect(isFeriado('2028-01-02')).toBe(false);
    expect(isFeriado('2027-09-17')).toBe(true); // 2027-09-18 is Saturday
    expect(isFeriado('2026-09-17')).toBe(false);
  });

  it('Código del Trabajo art. 35 ter: Monday 17 or Friday 20 September', () => {
    expect(isFeriado('2029-09-17')).toBe(true); // 18-19 Tue-Wed
    expect(isFeriado('2024-09-20')).toBe(true); // 18-19 Wed-Thu
    expect(isFeriado('2025-09-17')).toBe(false); // 18-19 Thu-Fri
    expect(isFeriado('2025-09-20')).toBe(false);
  });
});

describe('Easter (Meeus/Jones/Butcher)', () => {
  it.each([
    [2000, '2000-04-23'],
    [2008, '2008-03-23'],
    [2011, '2011-04-24'],
    [2019, '2019-04-21'],
    [2024, '2024-03-31'],
    [2025, '2025-04-20'],
    [2026, '2026-04-05'],
    [2027, '2027-03-28'],
    [2038, '2038-04-25'],
    [2285, '2285-03-22'],
  ])('%i → %s', (year, date) => {
    expect(epochDayToCalendarDate(easterSunday(year))).toBe(date);
  });
});

describe('June solstice (Ley 21.357)', () => {
  it('is never within 5 minutes of midnight in Chile for supported years', () => {
    // Guards the ΔT approximation and the algorithm error (< 1 min). Closest year: 2079 (~9.7 min).
    for (let year = FERIADOS_MIN_YEAR; year <= FERIADOS_MAX_YEAR; year++) {
      expect(minutesFromLocalMidnight(year), String(year)).toBeGreaterThan(5);
    }
  });

  it('falls on 20 or 21 June', () => {
    for (let year = FERIADOS_MIN_YEAR; year <= FERIADOS_MAX_YEAR; year++) {
      const f = getFeriados(year).find((x) => x.law === 'Ley 21.357');
      expect(['20', '21']).toContain(f?.date.slice(8));
    }
  });
});

describe('isFeriado / getFeriadosOn', () => {
  it('accepts strings and UTC dates', () => {
    expect(isFeriado('2025-09-18')).toBe(true);
    expect(isFeriado(new Date(Date.UTC(2025, 8, 18, 23, 59)))).toBe(true);
    expect(isFeriado(new Date(Date.UTC(2025, 8, 17, 23, 59)))).toBe(false);
    expect(isFeriado('2025-09-21')).toBe(false); // a Sunday is not a holiday by itself
    expect(getFeriadosOn('2025-06-29').map((f) => f.name)).toEqual([
      'San Pedro y San Pablo',
      'Elecciones primarias presidenciales',
    ]);
  });

  it.each(['2025-02-30', '2025-13-01', '2025-1-01', '25-01-01', 'hoy', '2025-00-10'])(
    'rejects %j',
    (bad) => {
      expect(() => isFeriado(bad as `${number}-${number}-${number}`)).toThrow(RangeError);
    },
  );

  it('rejects non-string, non-Date input from JavaScript callers', () => {
    expect(() => isFeriado(20250918 as unknown as `${number}-${number}-${number}`)).toThrow(
      RangeError,
    );
  });

  it('rejects invalid Date objects', () => {
    expect(() => isFeriado(new Date(Number.NaN))).toThrow(RangeError);
  });
});

describe('isDiaHabil', () => {
  it('excludes weekends and holidays', () => {
    expect(isDiaHabil('2025-09-17')).toBe(true); // Wednesday
    expect(isDiaHabil('2025-09-18')).toBe(false); // holiday
    expect(isDiaHabil('2025-09-20')).toBe(false); // Saturday
    expect(isDiaHabil('2025-09-21')).toBe(false); // Sunday
  });

  it('optionally counts Saturdays', () => {
    expect(isDiaHabil('2025-09-20', { saturdayIsBusinessDay: true })).toBe(true);
    expect(isDiaHabil('2025-09-21', { saturdayIsBusinessDay: true })).toBe(false);
    expect(isDiaHabil('2024-03-30', { saturdayIsBusinessDay: true })).toBe(false); // Sábado Santo
  });

  it('respects territory', () => {
    expect(isDiaHabil('2025-06-09')).toBe(true);
    expect(isDiaHabil('2026-08-20')).toBe(true);
    expect(isDiaHabil('2026-08-20', { territory: '16101' })).toBe(false);
  });
});

describe('addDiasHabiles', () => {
  it.each([
    ['2025-09-17', 1, '2025-09-22'],
    ['2025-09-17', 0, '2025-09-17'],
    ['2025-09-20', 0, '2025-09-20'],
    ['2025-09-22', -1, '2025-09-17'],
    ['2025-04-17', 1, '2025-04-21'], // Semana Santa
    ['2025-12-24', 1, '2025-12-26'],
    ['2025-12-31', 1, '2026-01-02'],
    ['2026-01-02', -1, '2025-12-31'],
    ['2025-01-01', 20, '2025-01-29'],
  ] as const)('addDiasHabiles(%s, %d) === %s', (date, n, expected) => {
    expect(addDiasHabiles(date, n)).toBe(expected);
  });

  it('supports Saturdays and territory', () => {
    expect(addDiasHabiles('2025-09-17', 1, { saturdayIsBusinessDay: true })).toBe('2025-09-20');
    expect(addDiasHabiles('2026-08-19', 1, { territory: '16101' })).toBe('2026-08-21');
    expect(addDiasHabiles('2026-08-19', 1)).toBe('2026-08-20');
  });

  it('is consistent with isDiaHabil and reversible', () => {
    let date = '2024-01-02' as const as `${number}-${number}-${number}`;
    for (let i = 0; i < 200; i++) {
      const next = addDiasHabiles(date, 1);
      expect(isDiaHabil(next)).toBe(true);
      expect(addDiasHabiles(next, -1)).toBe(date);
      date = next;
    }
  });

  it('validates n and range', () => {
    expect(() => addDiasHabiles('2025-01-01', 1.5)).toThrow(RangeError);
    expect(() => addDiasHabiles('2025-01-01', Number.NaN)).toThrow(RangeError);
    expect(() => addDiasHabiles('2024-01-02', -10)).toThrow(RangeError); // crosses into 2023
    expect(() => addDiasHabiles('2025-01-01', 1e9)).toThrow(RangeError);
  });
});

describe('rules table', () => {
  it('every rule cites a law', () => {
    for (const rule of RULES) expect(rule.law).toMatch(/^(Ley|Código)/);
  });
});
