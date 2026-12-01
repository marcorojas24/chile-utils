import { Module } from '@nestjs/common';
import { IndicadoresConfigurableModule } from './indicadores.module-definition.js';
import { IndicadoresService } from './indicadores.service.js';

/**
 * Registers {@link IndicadoresService}.
 *
 * @example
 * ```ts
 * IndicadoresModule.forRoot({})                                     // mindicador.cl
 * IndicadoresModule.forRoot({ provider: new CmfProvider({ apiKey }), isGlobal: true })
 * IndicadoresModule.forRootAsync({
 *   inject: [ConfigService],
 *   useFactory: (config: ConfigService) => ({
 *     provider: new CmfProvider({ apiKey: config.getOrThrow('CMF_API_KEY') }),
 *   }),
 * })
 * ```
 */
@Module({
  providers: [IndicadoresService],
  exports: [IndicadoresService],
})
export class IndicadoresModule extends IndicadoresConfigurableModule {}
