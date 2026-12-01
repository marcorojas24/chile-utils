---
'@planofocal/chile-utils': minor
'@planofocal/ngx-chile': minor
'@planofocal/nestjs-chile': minor
---

First public release.

- `@planofocal/chile-utils`: RUT (parse, validate, format, input mask, test generator),
  CLP/UF/UTM formatting and exact conversions, feriados 2024–2099 with the law behind each
  rule, business-day arithmetic, and the official SUBDERE territorial codes (16 regiones,
  56 provincias, 346 comunas).
- `@planofocal/ngx-chile`: `rutValidator`, `chRut` and `chRutInput` directives and the
  `rut`, `clp`, `uf` and `utm` pipes for Angular 17+.
- `@planofocal/nestjs-chile`: `ParseRutPipe`, `@IsRut` and `IndicadoresModule` (UF, UTM,
  dólar, euro from mindicador.cl or the CMF API) for NestJS 10+.
