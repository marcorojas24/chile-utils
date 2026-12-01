# Getting started

| Package                                | For                    | Requires          |
| -------------------------------------- | ---------------------- | ----------------- |
| [`@planofocal/chile-utils`](/core/rut) | Any JS runtime/browser | Node ≥ 18, ES2020 |
| [`@planofocal/ngx-chile`](/angular/)   | Angular apps           | Angular 17–22     |
| [`@planofocal/nestjs-chile`](/nestjs/) | NestJS apps            | NestJS 10–12      |

```sh
npm install @planofocal/chile-utils
# or the adapters (they install the core)
npm install @planofocal/ngx-chile
npm install @planofocal/nestjs-chile
```

The core ships ESM and CommonJS with typings for both, and is split into subpaths so
bundlers only include what you import:

```ts
import { validateRut, formatRut } from '@planofocal/chile-utils/rut';
import { formatCLP, clpToUf } from '@planofocal/chile-utils/moneda';
import { isDiaHabil, addDiasHabiles } from '@planofocal/chile-utils/feriados';
import { getComunasByRegion, searchComunas } from '@planofocal/chile-utils/territorio';

// or everything from the root
import { validateRut, formatCLP } from '@planofocal/chile-utils';
```

## A taste

```ts
validateRut('12.345.678-5'); // true
formatRut('123456785'); // '12.345.678-5'

formatCLP(1234567); // '$1.234.567'
clpToUf(1_000_000, 39643.59); // 25.22

isDiaHabil('2025-09-19'); // false (Fiestas Patrias)
addDiasHabiles('2025-09-17', 1); // '2025-09-22'

searchComunas('san', { limit: 3 }).map((c) => c.name);
// ['San Antonio', 'San Bernardo', 'San Carlos']
```
