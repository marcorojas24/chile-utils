import { isCalendarDate, type CalendarDate } from '@planofocal/chile-utils/feriados';
import { IndicadoresError } from '../errors.js';
import type {
  HttpProviderOptions,
  Indicador,
  IndicadoresProvider,
  IndicadorValue,
} from '../types.js';
import { httpGet, trimBaseUrl } from './http.js';

const NAME = 'mindicador';

/**
 * [mindicador.cl](https://mindicador.cl): free, no API key, values sourced from the Banco
 * Central. Endpoint `GET /api/{indicador}/{dd-mm-yyyy}` returns
 * `{ serie: [{ fecha: ISO-8601, valor: number }] }` (empty `serie` when there is no value).
 *
 * Not an official government service: prefer {@link CmfProvider} when you need an
 * authoritative source and an SLA.
 */
export class MindicadorProvider implements IndicadoresProvider {
  readonly name = NAME;
  private readonly baseUrl: string;

  constructor(private readonly options: HttpProviderOptions = {}) {
    this.baseUrl = trimBaseUrl(options.baseUrl ?? 'https://mindicador.cl/api');
  }

  async fetch(indicador: Indicador, date: CalendarDate): Promise<IndicadorValue | null> {
    const [year, month, day] = date.split('-');
    const url = `${this.baseUrl}/${indicador}/${day ?? ''}-${month ?? ''}-${year ?? ''}`;
    const response = await httpGet(url, url, this.options, NAME);
    if (!response.ok) {
      throw new IndicadoresError(
        'HTTP',
        `${NAME}: HTTP ${response.status} (${url})`,
        NAME,
        response.status,
      );
    }
    return parseMindicador(response.body, indicador, url);
  }
}

function parseMindicador(body: string, indicador: Indicador, url: string): IndicadorValue | null {
  let payload: unknown;
  try {
    payload = JSON.parse(body);
  } catch (cause) {
    throw invalid(url, { cause });
  }
  if (typeof payload !== 'object' || payload === null || !('serie' in payload)) throw invalid(url);
  const { serie } = payload;
  if (!Array.isArray(serie)) throw invalid(url);
  if (serie.length === 0) return null;

  const first: unknown = serie[0];
  if (typeof first !== 'object' || first === null || !('fecha' in first) || !('valor' in first)) {
    throw invalid(url);
  }
  const { fecha, valor } = first;
  // `fecha` is Chilean midnight expressed in UTC (03:00Z or 04:00Z): the UTC date is the
  // Chilean date.
  const dateText = typeof fecha === 'string' ? fecha.slice(0, 10) : undefined;
  if (
    !isCalendarDate(dateText) ||
    typeof valor !== 'number' ||
    !Number.isFinite(valor) ||
    valor <= 0
  ) {
    throw invalid(url);
  }
  return { indicador, date: dateText, value: valor, source: NAME };
}

function invalid(url: string, options?: { cause?: unknown }): IndicadoresError {
  return new IndicadoresError(
    'INVALID_RESPONSE',
    `${NAME}: unexpected payload (${url})`,
    NAME,
    undefined,
    options,
  );
}
