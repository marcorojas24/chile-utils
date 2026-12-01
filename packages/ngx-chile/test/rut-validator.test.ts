import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  FormControl,
  FormsModule,
  NgModel,
  Validators,
  type AbstractControl,
} from '@angular/forms';
import { By } from '@angular/platform-browser';
import { describe, expect, it } from 'vitest';
import { RutValidatorDirective, rutValidator } from '@planofocal/ngx-chile';

describe('rutValidator', () => {
  it('accepts valid RUTs in any layout', () => {
    for (const value of ['12.345.678-5', '12345678-5', '123456785', '1-9']) {
      expect(rutValidator(new FormControl(value))).toBeNull();
    }
  });

  it('treats empty values as valid (pair it with Validators.required)', () => {
    for (const value of [null, undefined, '']) {
      expect(rutValidator(new FormControl(value))).toBeNull();
    }
    const control = new FormControl('', [
      (c: AbstractControl) => Validators.required(c),
      rutValidator,
    ]);
    expect(control.errors).toEqual({ required: true });
  });

  it('reports the core error code', () => {
    expect(rutValidator(new FormControl('12.345.678-9'))?.rut.code).toBe('INVALID_DV');
    expect(rutValidator(new FormControl('12.34'))?.rut.code).toBe('INVALID_FORMAT');
    expect(rutValidator(new FormControl(123456785))?.rut.code).toBe('INVALID_FORMAT');
  });
});

@Component({
  standalone: true,
  imports: [FormsModule, RutValidatorDirective],
  template: `<input name="rut" [ngModel]="rut()" [chRut]="enabled()" />`,
})
class TemplateDrivenHost {
  readonly rut = signal('12.345.678-9');
  readonly enabled = signal(true);
}

@Component({
  standalone: true,
  imports: [FormsModule, RutValidatorDirective],
  template: `<input name="rut" [(ngModel)]="rut" chRut />`,
})
class BareAttributeHost {
  rut = '12.345.678-9';
}

describe('RutValidatorDirective', () => {
  async function render<T>(component: new () => T) {
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    await fixture.whenStable();
    const model = fixture.debugElement.query(By.css('input')).injector.get(NgModel);
    return { fixture, model };
  }

  it('validates with a bare attribute', async () => {
    const { model } = await render(BareAttributeHost);
    expect(model.errors?.['rut']).toMatchObject({ code: 'INVALID_DV' });
  });

  it('re-validates when the binding toggles', async () => {
    const { fixture, model } = await render(TemplateDrivenHost);
    expect(model.valid).toBe(false);

    fixture.componentInstance.enabled.set(false);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(model.valid).toBe(true);

    fixture.componentInstance.enabled.set(true);
    fixture.componentInstance.rut.set('12.345.678-5');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(model.valid).toBe(true);
  });
});
