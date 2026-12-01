import { Inject, Injectable } from '@nestjs/common';
import { isCalendarDate, todayInChile, type CalendarDate } from '@planofocal/chile-utils/feriados';
import { clpToUf, clpToUtm, ufToClp, utmToClp } from '@planofocal/chile-utils/moneda';
import { InMemoryIndicadoresCache, type IndicadoresCache } from './cache.js';
import { IndicadoresError } from './errors.js';
import {
  INDICADORES_MODULE_OPTIONS,
  type IndicadoresModuleOptions,
} from './indicadores.module-definition.js';
import { MindicadorProvider } from './providers/mindicador.js';
import {
  INDICADORES,
  type Indicador,
  type IndicadoresProvider,
  type IndicadorValue,
} from './types.js';

const HOUR = 3_600_000;

/**
 * Looks up UF, UTM, dólar and euro values with caching and request de-duplication
 * (concurrent calls for the same value share one HTTP request).
 *
 * Dates are Chilean calendar dates (`YYYY-MM-DD`); omitted, they default to today in Chile.
 */
@Injectable()
export class IndicadoresService {
  private readonly provider: IndicadoresProvider;
  private readonly cache: IndicadoresCache | undefined;
  private readonly ttlMs: number;
  private readonly missTtlMs: number;
  private readonly today: () => CalendarDate;
  private readonly inFlight = new Map<string, Promise<IndicadorValue | null>>();

  constructor(@Inject(INDICADORES_MODULE_OPTIONS) options: IndicadoresModuleOptions) {
    this.provider = options.provider ?? new MindicadorProvider();
    this.cache =
      options.cache === false ? undefined : (options.cache ?? new InMemoryIndicadoresCache());
    this.ttlMs = options.ttlMs ?? 6 * HOUR;
    this.missTtlMs = options.missTtlMs ?? 300_000;
    this.today = options.today ?? (() => todayInChile());
  }

  /** Value for `date`, or `null` when the source has none (e.g. `dolar` on a Sunday). */
  async get(indicador: Indicador, date?: CalendarDate): Promise<IndicadorValue | null> {
    if (!(INDICADORES as readonly string[]).includes(indicador)) {
      throw new TypeError(`Unknown indicador "${indicador}"; expected ${INDICADORES.join(', ')}`);
    }
    const day = date ?? this.today();
    if (!isCalendarDate(day)) {
      throw new RangeError(`Invalid calendar date "${String(day)}", expected YYYY-MM-DD`);
    }
    const key = `${this.provider.name}:${indicador}:${day}`;

    const cached = await this.cache?.get(key);
    if (cached !== undefined) return cached;

    const pending = this.inFlight.get(key);
    if (pending) return pending;

    const request = this.load(key, indicador, day).finally(() => this.inFlight.delete(key));
    this.inFlight.set(key, request);
    return request;
  }

  /** Like {@link get} but throws `IndicadoresError` with code `NOT_FOUND` instead of `null`. */
  async getOrThrow(indicador: Indicador, date?: CalendarDate): Promise<IndicadorValue> {
    const value = await this.get(indicador, date);
    if (value === null) {
      throw new IndicadoresError(
        'NOT_FOUND',
        `${this.provider.name}: no ${indicador} value for ${date ?? 'today'}`,
        this.provider.name,
      );
    }
    return value;
  }

  /** UF value in pesos. @throws {IndicadoresError} `NOT_FOUND` when unpublished. */
  async uf(date?: CalendarDate): Promise<number> {
    return (await this.getOrThrow('uf', date)).value;
  }

  /** UTM value of the month containing `date`. */
  async utm(date?: CalendarDate): Promise<number> {
    return (await this.getOrThrow('utm', date)).value;
  }

  /** Dólar observado. Not published on weekends and bank holidays. */
  async dolar(date?: CalendarDate): Promise<number> {
    return (await this.getOrThrow('dolar', date)).value;
  }

  /** Euro. Not published on weekends and bank holidays. */
  async euro(date?: CalendarDate): Promise<number> {
    return (await this.getOrThrow('euro', date)).value;
  }

  /** Pesos → UF at the value of `date` (exact decimal arithmetic, 2 decimals by default). */
  async clpToUf(clp: number, date?: CalendarDate, decimals?: number): Promise<number> {
    const uf = await this.uf(date);
    return clpToUf(clp, uf, decimals === undefined ? {} : { decimals });
  }

  /** UF → pesos at the value of `date`, rounded to whole pesos. */
  async ufToClp(amount: number, date?: CalendarDate): Promise<number> {
    return ufToClp(amount, await this.uf(date));
  }

  /** Pesos → UTM at the value of the month containing `date`. */
  async clpToUtm(clp: number, date?: CalendarDate, decimals?: number): Promise<number> {
    const utm = await this.utm(date);
    return clpToUtm(clp, utm, decimals === undefined ? {} : { decimals });
  }

  /** UTM → pesos at the value of the month containing `date`. */
  async utmToClp(amount: number, date?: CalendarDate): Promise<number> {
    return utmToClp(amount, await this.utm(date));
  }

  private async load(
    key: string,
    indicador: Indicador,
    day: CalendarDate,
  ): Promise<IndicadorValue | null> {
    const value = await this.provider.fetch(indicador, day);
    await this.cache?.set(key, value, value === null ? this.missTtlMs : this.ttlMs);
    return value;
  }
}
