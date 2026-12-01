import { describe, expect, it } from 'vitest';
import { isCalendarDate, todayInChile } from '../src/feriados/index.js';

describe('isCalendarDate', () => {
  it.each(['2024-02-29', '2025-12-31', '2099-01-01'])('accepts %s', (value) => {
    expect(isCalendarDate(value)).toBe(true);
  });

  it.each(['2025-02-29', '2025-13-01', '2025-00-10', '2025-1-01', '20250101', '', null, 20250101])(
    'rejects %j',
    (value) => {
      expect(isCalendarDate(value)).toBe(false);
    },
  );
});

describe('todayInChile', () => {
  it('uses winter time (UTC−4)', () => {
    expect(todayInChile(new Date('2025-06-21T02:42:00Z'))).toBe('2025-06-20');
    expect(todayInChile(new Date('2025-06-21T04:00:00Z'))).toBe('2025-06-21');
  });

  it('uses summer time (UTC−3)', () => {
    expect(todayInChile(new Date('2026-01-01T02:59:59Z'))).toBe('2025-12-31');
    expect(todayInChile(new Date('2026-01-01T03:00:00Z'))).toBe('2026-01-01');
  });

  it('defaults to now and rejects invalid dates', () => {
    expect(isCalendarDate(todayInChile())).toBe(true);
    expect(() => todayInChile(new Date(Number.NaN))).toThrow(RangeError);
  });
});
