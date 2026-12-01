# @planofocal/nestjs-chile

NestJS 10+ adapters for [`@planofocal/chile-utils`](https://www.npmjs.com/package/@planofocal/chile-utils).

```ts
import { IndicadoresModule, CmfProvider, ParseRutPipe } from '@planofocal/nestjs-chile';
import { IsRut } from '@planofocal/nestjs-chile/class-validator';

@Module({
  imports: [IndicadoresModule.forRoot({ provider: new CmfProvider({ apiKey }) })],
})
export class AppModule {}

@Get(':rut')
find(@Param('rut', ParseRutPipe) rut: string) {} // always '12345678-5'

class CreateClienteDto {
  @IsRut() rut!: string;
}
```

- `ParseRutPipe`: validates and normalises RUTs (`400` with the core error `code`).
- `@IsRut()`: class-validator decorator (optional peer dependency).
- `IndicadoresModule`: UF, UTM, dólar and euro from mindicador.cl (default, no key) or the
  CMF's official API, with an in-memory LRU cache (pluggable) and request de-duplication.

Tested against NestJS 10 and the latest major.

Full documentation: https://marcorojas24.github.io/chile-utils/
