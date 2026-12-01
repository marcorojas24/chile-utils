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

## Modules

### RUT

```ts
import { parseRut, formatRut, maskRut } from '@planofocal/chile-utils/rut';

parseRut('12.345.678-9');
// { ok: false, error: { code: 'INVALID_DV', message: 'RUT check digit does not match' } }
formatRut('12.345.678-5', { style: 'dash' }); // '12345678-5'
```

Error codes: `EMPTY`, `INVALID_CHARACTER`, `INVALID_FORMAT`, `TOO_SHORT`, `TOO_LONG`,
`INVALID_DV`. `generateRut()` (subpath `rut/testing`) creates valid fixtures.
[Docs →](https://marcorojas24.github.io/chile-utils/core/rut)

### Moneda (CLP, UF, UTM)

```ts
import { formatCLP, formatUF, parseCLP, ufToClp } from '@planofocal/chile-utils/moneda';

formatCLP(-1234); // '$-1.234' (CLDR es-CL)
formatUF(1234.5); // 'UF 1.234,50'
parseCLP('$1.234.567'); // { ok: true, value: 1234567 }
ufToClp(2.5, 39643.59); // 99109
```

[Docs →](https://marcorojas24.github.io/chile-utils/core/moneda)

### Feriados

```ts
import { getFeriados, isFeriado, addDiasHabiles } from '@planofocal/chile-utils/feriados';

isFeriado('2025-06-20'); // true — Día de los Pueblos Indígenas (winter solstice, Ley 21.357)
getFeriados(2025, { territory: '15' }); // national + Arica y Parinacota (7 June)
addDiasHabiles('2025-09-22', -1); // '2025-09-17'
```

Years 2024–2099. Each `Feriado` includes `law`, `irrenunciable`, `scope` and `movedFrom`.
[Docs →](https://marcorojas24.github.io/chile-utils/core/feriados)

### Territorio

```ts
import { getRegiones, getComuna, findComuna } from '@planofocal/chile-utils/territorio';

getRegiones({ order: 'geographic' })[0].name; // 'Arica y Parinacota'
getComuna(13101); // { code: '13101', name: 'Santiago', provinciaCode: '131', regionCode: '13' }
findComuna('nunoa')?.name; // 'Ñuñoa'
```

[Docs →](https://marcorojas24.github.io/chile-utils/core/territorio)

### Angular

```ts
import { CHILE_FORMS, CHILE_PIPES, rutValidator } from '@planofocal/ngx-chile';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, CHILE_FORMS, CHILE_PIPES],
  template: `<input [formControl]="rut" chRutInput /> {{ total | clp }}`,
})
export class ClienteComponent {
  readonly rut = new FormControl('', [Validators.required, rutValidator]);
  total = 1234567;
}
```

[Docs →](https://marcorojas24.github.io/chile-utils/angular/)

### NestJS

```ts
import { IndicadoresModule, IndicadoresService, ParseRutPipe } from '@planofocal/nestjs-chile';
import { IsRut } from '@planofocal/nestjs-chile/class-validator';

@Module({ imports: [IndicadoresModule.forRoot({ isGlobal: true })] }) // mindicador.cl
export class AppModule {}

@Get(':rut')
find(@Param('rut', ParseRutPipe) rut: string) {} // '12345678-5', or 400 with the error code

class CreateClienteDto {
  @IsRut() rut!: string;
}
```

`IndicadoresService` returns UF, UTM, dólar and euro (mindicador.cl or the official CMF API)
with caching and request de-duplication. [Docs →](https://marcorojas24.github.io/chile-utils/nestjs/)

## Compatibility

| Package                    | Runtime / framework                 | Tested in CI                                     |
| -------------------------- | ----------------------------------- | ------------------------------------------------ |
| `@planofocal/chile-utils`  | Node ≥ 18, modern browsers (ES2020) | Node 18, 20, 22, 24 · Chromium, Firefox, WebKit  |
| `@planofocal/ngx-chile`    | Angular 17–22                       | Angular 17 and latest (sources and linked build) |
| `@planofocal/nestjs-chile` | NestJS 10–12, Node ≥ 18             | NestJS 10, 11 and latest                         |

## Development

```sh
pnpm install
pnpm build            # adapters lint and type-check against the core's build
pnpm test             # 355 tests across the three packages
pnpm test:coverage    # thresholds: 95 % core, 90 % adapters
pnpm lint && pnpm typecheck && pnpm check:package
```

Releases are automated with [Changesets](https://github.com/changesets/changesets): merging
the "Version Packages" pull request publishes to npm with provenance.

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
