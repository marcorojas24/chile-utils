import { isCalendarDate, type CalendarDate } from '@planofocal/chile-utils/feriados';
import { IndicadoresError } from '../errors.js';
import type {
  HttpProviderOptions,
  Indicador,
  IndicadoresProvider,
  IndicadorValue,
} from '../types.js';
import { httpGet, trimBaseUrl } from './http.js';

const NAME = 'cmf';

export interface CmfProviderOptions extends HttpProviderOptions {
  /** API key issued free of charge at https://api.cmfchile.cl. */
  readonly apiKey: string;
}

/** Resource path and XML element name per indicator, as documented by the CMF. */
const RESOURCES: Readonly<Record<Indicador, { readonly path: string; readonly element: string }>> =
  {
    uf: { path: 'uf', element: 'UF' },
    utm: { path: 'utm', element: 'UTM' },
    dolar: { path: 'dolar', element: 'Dolar' },
    euro: { path: 'euro', element: 'Euro' },
  };

/**
 * Official source: the Comisión para el Mercado Financiero's "API CMF Bancos" v3
 * (https://api.cmfchile.cl/documentacion/UF.html). Requires a free API key.
 *
 * Uses the documented XML format: `<UFs><UF><Valor>20.939,49</Valor><Fecha>2010-01-01</Fecha>
 * </UF></UFs>` (`UTMs/UTM`, `Dolares/Dolar`, `Euros/Euro`). Daily indicators are queried
 * with `/{indicador}/{yyyy}/{mm}/dias/{dd}` and UTM with `/utm/{yyyy}/{mm}`. A `404` is
 * treated as "no value for that date".
 */
export class CmfProvider implements IndicadoresProvider {
  readonly name = NAME;
  private readonly baseUrl: string;

  constructor(private readonly options: CmfProviderOptions) {
    if (typeof options.apiKey !== 'string' || options.apiKey.trim() === '') {
      throw new TypeError('CmfProvider: apiKey is required');
    }
    this.baseUrl = trimBaseUrl(
      options.baseUrl ?? 'https://api.cmfchile.cl/api-sbifv3/recursos_api',
    );
  }

  async fetch(indicador: Indicador, date: CalendarDate): Promise<IndicadorValue | null> {
    const { path, element } = RESOURCES[indicador];
    const [year = '', month = '', day = ''] = date.split('-');
    const resource =
      indicador === 'utm' ? `${path}/${year}/${month}` : `${path}/${year}/${month}/dias/${day}`;
    const safeUrl = `${this.baseUrl}/${resource}?formato=xml`;
    const url = `${safeUrl}&apikey=${encodeURIComponent(this.options.apiKey)}`;

    const response = await httpGet(url, safeUrl, this.options, NAME);
    if (response.status === 404) return null;
    if (response.status === 401 || response.status === 403) {
      throw new IndicadoresError(
        'AUTH',
        `${NAME}: API key rejected (HTTP ${response.status})`,
        NAME,
        response.status,
      );
    }
    if (!response.ok) {
      throw new IndicadoresError(
        'HTTP',
        `${NAME}: HTTP ${response.status} (${safeUrl})`,
        NAME,
        response.status,
      );
    }

    const entries = parseCmfXml(response.body, element, safeUrl);
    const wanted = indicador === 'utm' ? `${year}-${month}-01` : date;
    const entry = entries.find((candidate) => candidate.date === wanted);
    return entry ? { indicador, date: entry.date, value: entry.value, source: NAME } : null;
  }
}

interface CmfEntry {
  readonly date: CalendarDate;
  readonly value: number;
}

/** Parses `<{element}>…<Fecha>yyyy-mm-dd</Fecha>…<Valor>1.234,56</Valor>…</{element}>`. */
function parseCmfXml(body: string, element: string, url: string): CmfEntry[] {
  if (!body.includes('<IndicadoresFinancieros')) throw invalid(url);
  const entries: CmfEntry[] = [];
  const block = new RegExp(`<${element}>([\\s\\S]*?)</${element}>`, 'g');
  for (const [, inner = ''] of body.matchAll(block)) {
    const fecha = /<Fecha>\s*([^<]+?)\s*<\/Fecha>/.exec(inner)?.[1];
    const valor = /<Valor>\s*([^<]+?)\s*<\/Valor>/.exec(inner)?.[1];
    const value = valor === undefined ? Number.NaN : parseChileanNumber(valor);
    if (!isCalendarDate(fecha) || !Number.isFinite(value) || value <= 0) throw invalid(url);
    entries.push({ date: fecha, value });
  }
  return entries;
}

/** `"20.939,49"` → `20939.49`; rejects anything that is not a well-formed es-CL number. */
function parseChileanNumber(text: string): number {
  if (!/^\d{1,3}(?:\.\d{3})*(?:,\d+)?$|^\d+(?:,\d+)?$/.test(text)) return Number.NaN;
  return Number(text.replaceAll('.', '').replace(',', '.'));
}

function invalid(url: string): IndicadoresError {
  return new IndicadoresError('INVALID_RESPONSE', `${NAME}: unexpected payload (${url})`, NAME);
}
