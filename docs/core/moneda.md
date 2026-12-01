# Moneda: CLP, UF, UTM

```ts
import {
  formatCLP,
  formatUF,
  formatUTM,
  parseCLP,
  clpToUf,
  ufToClp,
  clpToUtm,
  utmToClp,
} from '@planofocal/chile-utils/moneda';
```

## Format

Output follows CLDR `es-CL` (the data behind `Intl.NumberFormat('es-CL')`), implemented
in the library so it is identical on every engine.

```ts
formatCLP(1234567); // '$1.234.567'
formatCLP(-1234); // '$-1.234'  (CLDR's negative pattern)
formatCLP(1234, { symbol: false }); // '1.234'
formatUF(1234.5); // 'UF 1.234,50'
formatUF(1, { decimals: 4 }); // 'UF 1,0000'
formatUTM(1.5); // 'UTM 1,50'
```

Rounding is half away from zero on the decimal value you see (`1.005` → `1,01`), not on
its binary approximation.

## Parse

```ts
parseCLP('$1.234.567'); // { ok: true, value: 1234567 }
parseCLP('1.23.4'); // { ok: false, error: { code: 'INVALID_FORMAT', … } }
```

## Convert

The core never fetches indicator values: pass the day's value (or use the NestJS
`IndicadoresService`). Arithmetic is exact (BigInt), results are rounded half away from
zero.

```ts
clpToUf(1_000_000, 39643.59); // 25.22  (2 decimals by default)
clpToUf(1_000_000, 39643.59, { decimals: 4 }); // 25.2248
ufToClp(2.5, 39643.59); // 99109  (whole pesos)
clpToUtm(1_000_000, 68923); // 14.51
utmToClp(3, 68923); // 206769
```
