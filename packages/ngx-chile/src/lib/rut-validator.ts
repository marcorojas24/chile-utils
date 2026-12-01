import { Directive, Input, booleanAttribute, forwardRef, type OnChanges } from '@angular/core';
import {
  NG_VALIDATORS,
  type AbstractControl,
  type ValidationErrors,
  type Validator,
} from '@angular/forms';
import { parseRut, type RutError } from '@planofocal/chile-utils/rut';

/** Shape of the `rut` entry in a control's `errors` when validation fails. */
export type RutValidationError = RutError;

/** `errors` object produced by {@link rutValidator}. */
export interface RutValidationErrors {
  readonly rut: RutValidationError;
}

/**
 * Validates that a control holds a valid Chilean RUT/RUN (any accepted layout: with dots,
 * dash only or compact). Following Angular's convention, empty values (`null`, `undefined`,
 * `''`) are considered valid: combine with `Validators.required` when the field is mandatory.
 * Non-string values fail with code `INVALID_FORMAT`.
 *
 * @example new FormControl('', [Validators.required, rutValidator])
 */
export function rutValidator(control: AbstractControl): RutValidationErrors | null {
  const value: unknown = control.value;
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string') {
    return { rut: { code: 'INVALID_FORMAT', message: 'El RUT debe ser un texto.' } };
  }
  const result = parseRut(value);
  return result.ok ? null : { rut: result.error };
}

/**
 * Template-driven counterpart of {@link rutValidator}. Add `chRut` to any form control;
 * bind `[chRut]="false"` to switch validation off dynamically.
 *
 * @example <input name="rut" ngModel chRut />
 */
@Directive({
  selector: '[chRut][formControlName],[chRut][formControl],[chRut][ngModel]',
  standalone: true,
  providers: [
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => RutValidatorDirective), multi: true },
  ],
})
export class RutValidatorDirective implements Validator, OnChanges {
  /** Enables or disables validation. An empty attribute (`chRut`) means enabled. */
  @Input({ transform: (value: unknown) => value === '' || booleanAttribute(value) })
  chRut = true;

  private onValidatorChange: (() => void) | undefined;

  ngOnChanges(): void {
    this.onValidatorChange?.();
  }

  validate(control: AbstractControl): ValidationErrors | null {
    return this.chRut ? rutValidator(control) : null;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }
}
