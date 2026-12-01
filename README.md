# chile-utils

[![CI](https://github.com/marcorojas24/chile-utils/actions/workflows/ci.yml/badge.svg)](https://github.com/marcorojas24/chile-utils/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@planofocal/chile-utils?label=%40planofocal%2Fchile-utils)](https://www.npmjs.com/package/@planofocal/chile-utils)
[![bundle](https://img.shields.io/badge/dependencies-0-brightgreen)](packages/chile-utils/package.json)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![docs](https://img.shields.io/badge/docs-vitepress-646cff)](https://marcorojas24.github.io/chile-utils/)

Chilean utilities for TypeScript, verified against official sources: **RUT**, **CLP / UF /
UTM**, **feriados** and **territorial codes**, plus adapters for **Angular** and **NestJS**.

| Package                                             | Version                                                              | What                                                       |
| --------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------- |
| [`@planofocal/chile-utils`](packages/chile-utils)   | ![npm](https://img.shields.io/npm/v/@planofocal/chile-utils?label=)  | Core, zero dependencies, any runtime (Node ≥ 18, browsers) |
| [`@planofocal/ngx-chile`](packages/ngx-chile)       | ![npm](https://img.shields.io/npm/v/@planofocal/ngx-chile?label=)    | Angular 17+: RUT validator and input mask, pipes           |
| [`@planofocal/nestjs-chile`](packages/nestjs-chile) | ![npm](https://img.shields.io/npm/v/@planofocal/nestjs-chile?label=) | NestJS 10+: `ParseRutPipe`, `@IsRut`, UF/UTM/dólar/euro    |

```sh
npm install @planofocal/chile-utils
```

```ts
import { validateRut, formatRut, maskRut } from '@planofocal/chile-utils/rut';
import { formatCLP, clpToUf } from '@planofocal/chile-utils/moneda';
import { isDiaHabil, addDiasHabiles, getFeriados } from '@planofocal/chile-utils/feriados';
import { searchComunas, getComunasByRegion } from '@planofocal/chile-utils/territorio';

validateRut('12.345.678-5'); // true
formatRut('123456785'); // '12.345.678-5'
maskRut('1234567', 7); // { value: '123.456-7', caret: 9 } — input masks in any framework

formatCLP(1234567); // '$1.234.567'
clpToUf(1_000_000, 39643.59); // 25.22 (exact decimal arithmetic)

isDiaHabil('2025-09-19'); // false
addDiasHabiles('2025-09-17', 1); // '2025-09-22'
getFeriados(2025)[0].law; // 'Ley 2.977; Ley 19.973'

searchComunas('ñuño')[0].code; // '13120'
```

## Why this library

- **Official data, traceable.** Each holiday cites its law on BCN LeyChile; election days
  cite the Dirección del Trabajo ruling; comunas are generated from SUBDERE's file and
  checked by SHA-256. A monthly workflow detects changes in the territorial source.
- **Correct by construction.** Strict TypeScript (`exactOptionalPropertyTypes`,
  `noUncheckedIndexedAccess`), `Result` types instead of exceptions on validation paths,
  property-based tests, ≥ 95 % coverage, money formatting tested for parity with `Intl`
  in Chromium, Firefox and WebKit.
- **Small and portable.** Zero dependencies, tree-shakeable subpath exports, ESM + CJS,
  typings validated with publint and Are The Types Wrong, published with npm provenance.

📚 **Documentation:** https://marcorojas24.github.io/chile-utils/

## Resumen en español

**chile-utils** reúne utilidades chilenas para TypeScript: validar, formatear y enmascarar
**RUT**; formatear y convertir **CLP, UF y UTM** con aritmética exacta; calcular **feriados**
(cada regla cita su ley) y **días hábiles**; y consultar **regiones, provincias y comunas**
generadas desde el archivo oficial de la SUBDERE. El núcleo no tiene dependencias y hay
adaptadores para **Angular 17+** y **NestJS 10+**. ¿Encontraste un dato incorrecto? Abre un
issue con la fuente oficial. Más detalles en la
[documentación en español](https://marcorojas24.github.io/chile-utils/guide/es).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Please follow the [Code of Conduct](CODE_OF_CONDUCT.md)
and report vulnerabilities as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © Marco Rojas. Data: SUBDERE (CUT), BCN LeyChile, Dirección del Trabajo.
