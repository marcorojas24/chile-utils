import { toEpochDay } from '../shared/calendar-date.js';

/**
 * Instant of the June (southern winter) solstice.
 *
 * Jean Meeus, *Astronomical Algorithms*, 2nd ed., chapter 27: mean solstice (Table 27.B,
 * years 2000–3000) corrected with the 24 periodic terms of Table 27.C. Accuracy is better
 * than one minute for the 21st century, far below what a calendar date needs.
 *
 * The result is a Julian Ephemeris Day (TT). The TT−UT difference (~70 s today) is
 * irrelevant at day resolution except within a minute of midnight, which the test-suite
 * checks does not happen for the supported years.
 */

const PERIODIC_TERMS: readonly (readonly [a: number, b: number, c: number])[] = [
  [485, 324.96, 1934.136],
  [203, 337.23, 32964.467],
  [199, 342.08, 20.186],
  [182, 27.85, 445267.112],
  [156, 73.14, 45036.886],
  [136, 171.52, 22518.443],
  [77, 222.54, 65928.934],
  [74, 296.72, 3034.906],
  [70, 243.58, 9037.513],
  [58, 119.81, 33718.147],
  [52, 297.17, 150.678],
  [50, 21.02, 2281.226],
  [45, 247.54, 29929.562],
  [44, 325.15, 31555.956],
  [29, 60.93, 4443.417],
  [18, 155.12, 67555.328],
  [17, 288.79, 4562.452],
  [16, 198.04, 62894.029],
  [14, 199.76, 31436.921],
  [12, 95.39, 14577.848],
  [12, 287.11, 31931.756],
  [12, 320.81, 34777.259],
  [9, 227.73, 1222.114],
  [8, 15.45, 16859.074],
];

const DEG = Math.PI / 180;
/** Julian Day of 1970-01-01T00:00Z. */
const JD_UNIX_EPOCH = 2440587.5;

/** @internal June solstice as a Julian Ephemeris Day. Valid for years 2000–3000. */
export function juneSolsticeJde(year: number): number {
  const y = (year - 2000) / 1000;
  const jde0 =
    2451716.56767 + 365241.62603 * y + 0.00325 * y ** 2 + 0.00888 * y ** 3 - 0.0003 * y ** 4;
  const t = (jde0 - 2451545.0) / 36525;
  const w = (35999.373 * t - 2.47) * DEG;
  const deltaLambda = 1 + 0.0334 * Math.cos(w) + 0.0007 * Math.cos(2 * w);
  let s = 0;
  for (const [a, b, c] of PERIODIC_TERMS) s += a * Math.cos((b + c * t) * DEG);
  return jde0 + (0.00001 * s) / deltaLambda;
}

/** @internal June solstice instant (TT) in milliseconds since the Unix epoch. */
export function juneSolsticeTime(year: number): number {
  return (juneSolsticeJde(year) - JD_UNIX_EPOCH) * 86_400_000;
}

/** Offset of Chile's continental time in June (winter time, UTC−4), in milliseconds. */
const CHILE_WINTER_OFFSET_MS = -4 * 3_600_000;
/** TT − UT (ΔT) for the 21st century, ~69–75 s. Only matters within a minute of midnight. */
const DELTA_T_MS = 70_000;

/**
 * Calendar day of the June solstice in **Chile's continental time (UTC−4)**, as an epoch day.
 *
 * Ley 21.357 sets the holiday on "el día del solsticio de invierno". The official calendar
 * follows the date in Chile: in 2025 the solstice was 2025-06-21T02:42Z, i.e. 22:42 on
 * 20 June in Chile, and the holiday was Friday 2025-06-20. In June, Chile's continental
 * territory is on winter time (UTC−4); a fixed offset keeps the module free of time-zone
 * data. The test-suite checks that no supported year has its solstice close enough to
 * midnight for that choice (or the algorithm's error) to matter.
 *
 * @internal
 */
export function juneSolsticeDay(year: number): number {
  const local = new Date(juneSolsticeTime(year) - DELTA_T_MS + CHILE_WINTER_OFFSET_MS);
  return toEpochDay(local.getUTCFullYear(), local.getUTCMonth() + 1, local.getUTCDate());
}

/** @internal Minutes between the local (UTC−4) solstice instant and the nearest midnight. */
export function minutesFromLocalMidnight(year: number): number {
  const local = juneSolsticeTime(year) - DELTA_T_MS + CHILE_WINTER_OFFSET_MS;
  const minutesOfDay = (((local / 60_000) % 1440) + 1440) % 1440;
  return Math.min(minutesOfDay, 1440 - minutesOfDay);
}
