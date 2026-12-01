import { ConfigurableModuleBuilder } from '@nestjs/common';
import type { CalendarDate } from '@planofocal/chile-utils/feriados';
import type { IndicadoresCache } from './cache.js';
import type { IndicadoresProvider } from './types.js';

export interface IndicadoresModuleOptions {
  /** Source of values. @default new MindicadorProvider() */
  readonly provider?: IndicadoresProvider;
  /** Cache implementation, or `false` to disable caching. @default new InMemoryIndicadoresCache() */
  readonly cache?: IndicadoresCache | false;
  /** Lifetime of a cached value. @default 6 hours */
  readonly ttlMs?: number;
  /** Lifetime of a cached "no value for that date" answer. @default 5 minutes */
  readonly missTtlMs?: number;
  /** "Today" when no date is given. @default todayInChile */
  readonly today?: () => CalendarDate;
}

export const {
  ConfigurableModuleClass: IndicadoresConfigurableModule,
  MODULE_OPTIONS_TOKEN: INDICADORES_MODULE_OPTIONS,
  OPTIONS_TYPE: INDICADORES_OPTIONS_TYPE,
  ASYNC_OPTIONS_TYPE: INDICADORES_ASYNC_OPTIONS_TYPE,
} = new ConfigurableModuleBuilder<IndicadoresModuleOptions>({ moduleName: 'Indicadores' })
  .setClassMethodName('forRoot')
  .setExtras({ isGlobal: false }, (definition, extras) => ({
    ...definition,
    global: extras.isGlobal,
  }))
  .build();
