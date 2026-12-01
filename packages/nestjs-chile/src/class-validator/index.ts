/**
 * class-validator integration. Lives on its own subpath so `class-validator` stays an
 * optional peer dependency:
 *
 * ```ts
 * import { IsRut } from '@planofocal/nestjs-chile/class-validator';
 * ```
 *
 * @packageDocumentation
 */
import {
  registerDecorator,
  type ValidationArguments,
  type ValidationOptions,
} from 'class-validator';
import { validateRut } from '@planofocal/chile-utils/rut';

/** `true` for strings holding a valid RUT in any accepted layout. */
export function isRut(value: unknown): boolean {
  return typeof value === 'string' && validateRut(value);
}

/**
 * Property decorator: the value must be a valid Chilean RUT/RUN. Supports every standard
 * `ValidationOptions` (`each`, `groups`, `message`, `always`…).
 *
 * @example
 * ```ts
 * class CreateClienteDto {
 *   @IsRut()
 *   rut!: string;
 * }
 * ```
 */
export function IsRut(validationOptions?: ValidationOptions): PropertyDecorator {
  return (target: object, propertyName: string | symbol): void => {
    registerDecorator({
      name: 'isRut',
      target: target.constructor,
      propertyName: propertyName.toString(),
      ...(validationOptions === undefined ? {} : { options: validationOptions }),
      validator: {
        validate: (value: unknown): boolean => isRut(value),
        defaultMessage: (args?: ValidationArguments): string =>
          `${args?.property ?? 'value'} must be a valid Chilean RUT`,
      },
    });
  };
}
