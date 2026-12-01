/*
 * Payloads captured from the real services, so the parsers are tested against what the
 * APIs actually return:
 * - mindicador.cl: responses of https://mindicador.cl/api/{indicador}/{dd-mm-yyyy},
 *   retrieved 2026-12-01.
 * - CMF: the XML examples published in the official documentation
 *   (https://api.cmfchile.cl/documentacion/{UF,UTM,Dolar,Euro}.html), retrieved 2026-12-01.
 */

export const MINDICADOR = {
  uf: '{"version":"1.7.0","autor":"mindicador.cl","codigo":"uf","nombre":"Unidad de fomento (UF)","unidad_medida":"Pesos","serie":[{"fecha":"2026-11-27T03:00:00.000Z","valor":41419.22}]}',
  utm: '{"version":"1.7.0","autor":"mindicador.cl","codigo":"utm","nombre":"Unidad Tributaria Mensual (UTM)","unidad_medida":"Pesos","serie":[{"fecha":"2026-11-01T03:00:00.000Z","valor":72440}]}',
  dolar:
    '{"version":"1.7.0","autor":"mindicador.cl","codigo":"dolar","nombre":"Dólar observado","unidad_medida":"Pesos","serie":[{"fecha":"2026-11-27T03:00:00.000Z","valor":1037.91}]}',
  euro: '{"version":"1.7.0","autor":"mindicador.cl","codigo":"euro","nombre":"Euro","unidad_medida":"Pesos","serie":[{"fecha":"2026-11-27T03:00:00.000Z","valor":1138.56}]}',
  dolarSunday:
    '{"version":"1.7.0","autor":"mindicador.cl","codigo":"dolar","nombre":"Dólar observado","unidad_medida":"Pesos","serie":[]}',
  unknown:
    '{"error":"500 Internal Server Error","message":"No se ha encontrado el indicador económico","description":null}',
} as const;

const xml = (inner: string): string =>
  `<IndicadoresFinancieros xsi:schemaLocation="https://api.sbif.cl/XMLSchema IndicadoresFinancieros-v1.0.xsd" SchemaVersion="1.0">${inner}</IndicadoresFinancieros>`;

export const CMF = {
  uf: xml('<UFs>\n<UF>\n<Valor>20.939,49</Valor>\n<Fecha>2010-01-01</Fecha>\n</UF>\n</UFs>'),
  utm: xml('<UTMs>\n<UTM>\n<Fecha>2010-01-01</Fecha>\n<Valor>36.679</Valor>\n</UTM>\n</UTMs>'),
  dolar: xml(
    '<Dolares>\n<Dolar>\n<Valor>505,70</Valor>\n<Fecha>2010-01-05</Fecha>\n</Dolar>\n</Dolares>',
  ),
  euro: xml('<Euros>\n<Euro>\n<Fecha>2010-01-05</Fecha>\n<Valor>729,30</Valor>\n</Euro>\n</Euros>'),
} as const;
