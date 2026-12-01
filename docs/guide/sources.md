# Data sources

## Territorio

- **Source:** SUBDERE, _Códigos Únicos Territoriales_ (`CUT_2018_v04.xls`), established by
  Decreto Exento N° 1.115 of 2018 (D.O. 21-09-2018).
- **Integrity:** the SHA-256 of the downloaded workbook is stored in
  `scripts/territorio/meta.json` and exposed at runtime as `territorioSource`.
- **Refresh:** a monthly GitHub Actions workflow downloads the file again and opens a pull
  request when it changed.

## Feriados

Every rule in `packages/chile-utils/src/feriados/rules.ts` cites its law, and the
verification log `FERIADOS-SOURCES.md` links each one on BCN LeyChile:

| Holiday                                                                     | Norm                                                  |
| --------------------------------------------------------------------------- | ----------------------------------------------------- |
| 1 Jan, Holy Friday/Saturday, 21 May, 15 Aug, 18–19 Sep, 1 Nov, 8 and 25 Dec | Ley 2.977                                             |
| 2 Jan when it is a Monday; 17 Sep (Friday)                                  | Ley 20.983                                            |
| 1 May                                                                       | Código del Trabajo; Ley 19.973                        |
| Día de los Pueblos Indígenas (solstice)                                     | Ley 21.357                                            |
| 7 Jun (Arica y Parinacota)                                                  | Ley 20.663                                            |
| 29 Jun, moved to Monday                                                     | Ley 18.432; Ley 19.668                                |
| 16 Jul                                                                      | Ley 20.148                                            |
| 20 Aug (Chillán and Chillán Viejo)                                          | Ley 20.768                                            |
| 17 Sep (Monday) / 20 Sep (Friday)                                           | Ley 20.215                                            |
| 12 Oct, moved to Monday                                                     | Ley 3.810 (as cited by DT ORD. 594/23); Ley 19.668    |
| 31 Oct, Iglesias Evangélicas                                                | Ley 20.299                                            |
| Irrenunciables for retail                                                   | Ley 19.973; Ley 20.629                                |
| Election days                                                               | Ley 18.700 art. 169 and Dirección del Trabajo rulings |

**Solstice:** the law does not name a time zone. The date is taken in continental Chile's
June time (UTC−4): in 2025 the solstice was 21 June 02:42 UTC, i.e. 20 June in Chile, and
the official holiday was Friday 20 June.

**Known pending items** (not included until published in the Diario Oficial): an announced
annual regional holiday for Magallanes on 21 September, and bill 17101-24, which would make
31 October immovable.

## Indicadores (NestJS)

- [mindicador.cl](https://mindicador.cl): free, no key, values from the Banco Central.
- [API CMF Bancos v3](https://api.cmfchile.cl): official, free API key.
