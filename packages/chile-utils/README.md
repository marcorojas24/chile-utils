# @planofocal/chile-utils

Zero-dependency, framework-agnostic Chilean utilities: RUT, territorio (CUT), CLP/UF/UTM and
feriados. Full documentation: see the repository README.

```ts
import { validateRut, formatRut } from '@planofocal/chile-utils/rut';
import { formatCLP, formatUF } from '@planofocal/chile-utils/moneda';
import { getFeriados, addDiasHabiles } from '@planofocal/chile-utils/feriados';
import { findComuna, getComunasByRegion } from '@planofocal/chile-utils/territorio';
```
