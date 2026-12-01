import { Pipe, type PipeTransform } from '@angular/core';
import {
  formatCLP,
  formatUF,
  formatUTM,
  type FormatCLPOptions,
  type FormatUnitOptions,
} from '@planofocal/chile-utils/moneda';
import {
  formatRut,
  parseRut,
  type ParsedRut,
  type RutFormatStyle,
} from '@planofocal/chile-utils/rut';

type Nullish = null | undefined;

/**
 * Formats a RUT. Invalid strings are returned unchanged so bad data never breaks a template.
 *
 * @example {{ '123456785' | rut }}           → 12.345.678-5
 * @example {{ user.rut | rut: 'dash' }}       → 12345678-5
 */
@Pipe({ name: 'rut', standalone: true })
export class RutPipe implements PipeTransform {
  transform(value: string | ParsedRut, style?: RutFormatStyle): string;
  transform(value: Nullish, style?: RutFormatStyle): null;
  transform(value: string | ParsedRut | Nullish, style?: RutFormatStyle): string | null;
  transform(value: string | ParsedRut | Nullish, style: RutFormatStyle = 'dots'): string | null {
    if (value === null || value === undefined) return null;
    if (typeof value !== 'string') return formatRut(value, { style });
    const parsed = parseRut(value);
    return parsed.ok ? formatRut(parsed.value, { style }) : value;
  }
}

/**
 * Formats Chilean pesos (`$1.234.567`). Like Angular's number pipes it throws for values
 * that are not finite numbers.
 *
 * @example {{ total | clp }}                       → $1.234.567
 * @example {{ total | clp: { symbol: false } }}    → 1.234.567
 */
@Pipe({ name: 'clp', standalone: true })
export class ClpPipe implements PipeTransform {
  transform(value: number, options?: FormatCLPOptions): string;
  transform(value: Nullish, options?: FormatCLPOptions): null;
  transform(value: number | Nullish, options?: FormatCLPOptions): string | null;
  transform(value: number | Nullish, options: FormatCLPOptions = {}): string | null {
    return value === null || value === undefined ? null : formatCLP(value, options);
  }
}

/**
 * Formats an amount in UF (`UF 1.234,50`).
 *
 * @example {{ monto | uf }}                    → UF 1.234,50
 * @example {{ monto | uf: { decimals: 4 } }}   → UF 1.234,5000
 */
@Pipe({ name: 'uf', standalone: true })
export class UfPipe implements PipeTransform {
  transform(value: number, options?: FormatUnitOptions): string;
  transform(value: Nullish, options?: FormatUnitOptions): null;
  transform(value: number | Nullish, options?: FormatUnitOptions): string | null;
  transform(value: number | Nullish, options: FormatUnitOptions = {}): string | null {
    return value === null || value === undefined ? null : formatUF(value, options);
  }
}

/**
 * Formats an amount in UTM (`UTM 1,50`).
 *
 * @example {{ multa | utm }} → UTM 1,50
 */
@Pipe({ name: 'utm', standalone: true })
export class UtmPipe implements PipeTransform {
  transform(value: number, options?: FormatUnitOptions): string;
  transform(value: Nullish, options?: FormatUnitOptions): null;
  transform(value: number | Nullish, options?: FormatUnitOptions): string | null;
  transform(value: number | Nullish, options: FormatUnitOptions = {}): string | null {
    return value === null || value === undefined ? null : formatUTM(value, options);
  }
}
