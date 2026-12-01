import {
  BadRequestException,
  Injectable,
  type ArgumentMetadata,
  type PipeTransform,
} from '@nestjs/common';
import {
  formatRut,
  parseRut,
  type RutError,
  type RutFormatStyle,
} from '@planofocal/chile-utils/rut';

export interface ParseRutPipeOptions {
  /** Layout of the returned string. @default 'dash' (`12345678-5`) */
  readonly style?: RutFormatStyle;
  /** Let `undefined`, `null` and `''` through as `undefined` instead of failing. @default false */
  readonly optional?: boolean;
  /** Builds the exception thrown for invalid input. Defaults to a 400 Bad Request. */
  readonly exceptionFactory?: (error: RutError, metadata?: ArgumentMetadata) => unknown;
}

/**
 * Validates and normalises a RUT coming from a route parameter, query string or body field.
 * Accepts any layout (`12.345.678-5`, `12345678-5`, `123456785`) and returns it in one
 * canonical layout, so the handler never deals with formatting.
 *
 * The default error is a `400 Bad Request` whose body carries the machine-readable `code`
 * from the core (`INVALID_DV`, `INVALID_FORMAT`…).
 *
 * @example
 * ```ts
 * @Get(':rut')
 * find(@Param('rut', ParseRutPipe) rut: string) {}               // '12345678-5'
 *
 * @Get()
 * list(@Query('rut', new ParseRutPipe({ optional: true })) rut?: string) {}
 * ```
 */
@Injectable()
export class ParseRutPipe implements PipeTransform<unknown, string | undefined> {
  private readonly style: RutFormatStyle;
  private readonly optional: boolean;
  private readonly exceptionFactory: NonNullable<ParseRutPipeOptions['exceptionFactory']>;

  constructor(options: ParseRutPipeOptions = {}) {
    this.style = options.style ?? 'dash';
    this.optional = options.optional ?? false;
    this.exceptionFactory = options.exceptionFactory ?? defaultExceptionFactory;
  }

  transform(value: unknown, metadata?: ArgumentMetadata): string | undefined {
    if (this.optional && (value === undefined || value === null || value === '')) {
      return undefined;
    }
    const result =
      typeof value === 'string'
        ? parseRut(value)
        : ({
            ok: false,
            error: { code: 'INVALID_FORMAT', message: 'El RUT debe ser un texto.' },
          } as const);
    if (!result.ok) throw this.exceptionFactory(result.error, metadata);
    return formatRut(result.value, { style: this.style });
  }
}

function defaultExceptionFactory(
  error: RutError,
  metadata?: ArgumentMetadata,
): BadRequestException {
  const field = metadata?.data;
  return new BadRequestException({
    statusCode: 400,
    error: 'Bad Request',
    message: field ? `${field}: ${error.message}` : error.message,
    code: error.code,
  });
}
