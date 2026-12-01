# @planofocal/chile-utils

Zero-dependency, framework-agnostic Chilean utilities for TypeScript and JavaScript,
verified against official sources.

```sh
npm install @planofocal/chile-utils
```

| Subpath                               | Highlights                                                                   |
| ------------------------------------- | ---------------------------------------------------------------------------- |
| `@planofocal/chile-utils/rut`         | `parseRut`, `validateRut`, `formatRut`, `maskRut` (input masks), `computeDv` |
| `@planofocal/chile-utils/rut/testing` | `generateRut` for fixtures                                                   |
| `@planofocal/chile-utils/moneda`      | `formatCLP`, `formatUF`, `formatUTM`, `parseCLP`, exact `clpToUf`/`ufToClp`… |
| `@planofocal/chile-utils/feriados`    | `getFeriados`, `isFeriado`, `isDiaHabil`, `addDiasHabiles`, `todayInChile`   |
| `@planofocal/chile-utils/territorio`  | 16 regiones, 56 provincias, 346 comunas; `searchComunas`, `findComuna`…      |

```ts
import { parseRut, formatRut } from '@planofocal/chile-utils/rut';
import { formatCLP, clpToUf } from '@planofocal/chile-utils/moneda';
import { getFeriados, addDiasHabiles } from '@planofocal/chile-utils/feriados';
import { searchComunas } from '@planofocal/chile-utils/territorio';

parseRut('12.345.678-9'); // { ok: false, error: { code: 'INVALID_DV', … } }
formatRut('123456785', { style: 'dash' }); // '12345678-5'
formatCLP(-1234); // '$-1.234'
clpToUf(1_000_000, 39643.59); // 25.22
addDiasHabiles('2025-09-17', 1); // '2025-09-22'
searchComunas('san', { limit: 3 }).map((c) => c.name); // ['San Antonio', 'San Bernardo', 'San Carlos']
```

- ESM and CommonJS, typings for both, `sideEffects: false`, ES2020.
- Holidays cite their law; the territorial dataset comes from SUBDERE's official file
  (SHA-256 recorded in `territorioSource`). Sources:
  [FERIADOS-SOURCES.md](https://github.com/marcorojas24/chile-utils/blob/main/packages/chile-utils/FERIADOS-SOURCES.md).

**Documentation:** https://marcorojas24.github.io/chile-utils/ ·
**Angular:** [`@planofocal/ngx-chile`](https://www.npmjs.com/package/@planofocal/ngx-chile) ·
**NestJS:** [`@planofocal/nestjs-chile`](https://www.npmjs.com/package/@planofocal/nestjs-chile)

MIT © Marco Rojas
