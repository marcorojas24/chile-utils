import type { CalendarDate } from '@planofocal/chile-utils/feriados';

/** Indicators every provider supports. */
export const INDICADORES = ['uf', 'utm', 'dolar', 'euro'] as const;

/**
 * - `uf`: Unidad de Fomento, daily value in pesos.
 * - `utm`: Unidad Tributaria Mensual, one value per month (dated the 1st).
 * - `dolar`: dólar observado, published on banking days only.
 * - `euro`: euro, published on banking days only.
 */
export type Indicador = (typeof INDICADORES)[number];

export interface IndicadorValue {
  readonly indicador: Indicador;
  /** Date the source assigns to the value (the 1st of the month for `utm`). */
  readonly date: CalendarDate;
  /** Value in Chilean pesos. */
  readonly value: number;
  /** {@link IndicadoresProvider.name} of the source. */
  readonly source: string;
}

/**
 * A source of indicator values. Implement it to plug in another API (e.g. the Banco
 * Central's BDE) or a database.
 */
export interface IndicadoresProvider {
  /** Short identifier, copied to {@link IndicadorValue.source}. */
  readonly name: string;
  /**
   * Value of `indicador` for `date`, or `null` when the source has none for that date
   * (weekends for `dolar`/`euro`, UF beyond the published period…).
   *
   * @throws {IndicadoresError} on network, HTTP or payload errors.
   */
  fetch(indicador: Indicador, date: CalendarDate): Promise<IndicadorValue | null>;
}

/** Minimal `fetch` contract used by the built-in providers. */
export type FetchLike = (
  input: string,
  init: { readonly signal: AbortSignal; readonly headers: Record<string, string> },
) => Promise<{ readonly ok: boolean; readonly status: number; text(): Promise<string> }>;

/** Options shared by the built-in HTTP providers. */
export interface HttpProviderOptions {
  /** Overrides the API root (proxies, mirrors, tests). */
  readonly baseUrl?: string;
  /** Custom `fetch` implementation. @default globalThis.fetch */
  readonly fetch?: FetchLike;
  /** Request timeout. @default 10_000 */
  readonly timeoutMs?: number;
}
