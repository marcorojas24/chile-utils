/*
 * Public API of @planofocal/ngx-chile.
 *
 * Every declaration is standalone; import them directly or through `CHILE_FORMS` /
 * `CHILE_PIPES` in a component's `imports`.
 */
import { ClpPipe, RutPipe, UfPipe, UtmPipe } from './lib/pipes';
import { RutInputDirective } from './lib/rut-input';
import { RutValidatorDirective } from './lib/rut-validator';

export { ClpPipe, RutPipe, UfPipe, UtmPipe } from './lib/pipes';
export { RutInputDirective } from './lib/rut-input';
export {
  RutValidatorDirective,
  rutValidator,
  type RutValidationError,
  type RutValidationErrors,
} from './lib/rut-validator';

/** RUT form helpers: the input mask and the template-driven validator. */
export const CHILE_FORMS = [RutInputDirective, RutValidatorDirective] as const;

/** Display pipes: `rut`, `clp`, `uf`, `utm`. */
export const CHILE_PIPES = [RutPipe, ClpPipe, UfPipe, UtmPipe] as const;
