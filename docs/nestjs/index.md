# NestJS · @planofocal/nestjs-chile

```sh
npm install @planofocal/nestjs-chile
npm install class-validator   # only if you use @IsRut
```

Supports NestJS 10 to 12.

## ParseRutPipe

Validates a RUT in any layout and hands the handler one canonical form.

```ts
import { Controller, Get, Param, Query } from '@nestjs/common';
import { ParseRutPipe } from '@planofocal/nestjs-chile';

@Controller('clientes')
export class ClientesController {
  @Get(':rut')
  find(@Param('rut', ParseRutPipe) rut: string) {
    // GET /clientes/12.345.678-5 → rut === '12345678-5'
  }

  @Get()
  list(@Query('rut', new ParseRutPipe({ optional: true, style: 'dots' })) rut?: string) {}
}
```

Invalid input answers `400` with the core's error code:

```json
{
  "statusCode": 400,
  "error": "Bad Request",
  "message": "rut: RUT check digit does not match",
  "code": "INVALID_DV"
}
```

Options: `style` (`'dash'` by default, `'dots'`, `'compact'`), `optional`, and
`exceptionFactory(error, metadata)` to throw your own exception.

## @IsRut (class-validator)

```ts
import { IsRut } from '@planofocal/nestjs-chile/class-validator';

export class CreateClienteDto {
  @IsRut()
  rut!: string;

  @IsRut({ each: true, message: 'RUT de socio inválido' })
  socios!: string[];
}
```

It lives on its own subpath so `class-validator` stays an optional peer dependency.

## IndicadoresModule: UF, UTM, dólar, euro

```ts
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CmfProvider, IndicadoresModule } from '@planofocal/nestjs-chile';

@Module({
  imports: [
    // mindicador.cl, no API key:
    // IndicadoresModule.forRoot({ isGlobal: true }),

    // Official CMF API:
    IndicadoresModule.forRootAsync({
      isGlobal: true,
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        provider: new CmfProvider({ apiKey: config.getOrThrow('CMF_API_KEY') }),
      }),
    }),
  ],
})
export class AppModule {}
```

```ts
@Injectable()
export class CotizacionService {
  constructor(private readonly indicadores: IndicadoresService) {}

  async total(clp: number) {
    const uf = await this.indicadores.uf(); // today in Chile
    const enUf = await this.indicadores.clpToUf(clp, '2026-11-27', 4);
    const dolar = await this.indicadores.get('dolar', '2026-11-29'); // null: no value on Sundays
  }
}
```

| Option      | Default                          |                                                 |
| ----------- | -------------------------------- | ----------------------------------------------- |
| `provider`  | `new MindicadorProvider()`       | `CmfProvider` or your own `IndicadoresProvider` |
| `cache`     | `new InMemoryIndicadoresCache()` | any `IndicadoresCache` (e.g. Redis), or `false` |
| `ttlMs`     | 6 hours                          | lifetime of a cached value                      |
| `missTtlMs` | 5 minutes                        | lifetime of a cached "no value for that date"   |
| `today`     | `todayInChile`                   | default date                                    |

Concurrent requests for the same value share one HTTP call. Failures throw
`IndicadoresError` with a `code`: `NETWORK`, `TIMEOUT`, `AUTH`, `HTTP`, `INVALID_RESPONSE`
or `NOT_FOUND` (from `uf()`, `getOrThrow()`… when the source has no value).

### Providers

- **`MindicadorProvider`**: [mindicador.cl](https://mindicador.cl), free and keyless.
  Not an official government service.
- **`CmfProvider`**: the Comisión para el Mercado Financiero's API (free key at
  [api.cmfchile.cl](https://api.cmfchile.cl)). Uses the documented XML format. The key never
  appears in error messages.

Both accept `baseUrl`, `fetch` and `timeoutMs` (10 s by default). To use another source,
implement `IndicadoresProvider`:

```ts
const provider: IndicadoresProvider = {
  name: 'bde',
  async fetch(indicador, date) {
    // return { indicador, date, value, source: 'bde' } or null
  },
};
```
