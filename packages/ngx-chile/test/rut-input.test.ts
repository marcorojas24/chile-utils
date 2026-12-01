import { Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { beforeEach, describe, expect, it } from 'vitest';
import { RutInputDirective, RutValidatorDirective } from '@planofocal/ngx-chile';
import type { RutFormatStyle } from '@planofocal/chile-utils/rut';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, RutInputDirective, RutValidatorDirective],
  template: `<input
    [formControl]="control"
    chRutInput
    chRut
    [displayStyle]="displayStyle()"
    [modelStyle]="modelStyle()"
  />`,
})
class ReactiveHost {
  control = new FormControl<string | null>(null);
  // Signals keep the host correct under OnPush, the default for components in newer majors.
  readonly displayStyle = signal<RutFormatStyle>('dots');
  readonly modelStyle = signal<RutFormatStyle>('dash');
}

@Component({
  standalone: true,
  imports: [FormsModule, RutInputDirective],
  template: `<input name="rut" [(ngModel)]="rut" chRutInput />`,
})
class NgModelHost {
  rut = '123456785';
}

function queryInput(fixture: ComponentFixture<unknown>): HTMLInputElement {
  const input = (fixture.nativeElement as HTMLElement).querySelector('input');
  if (!input) throw new Error('input not rendered');
  return input;
}

/** Simulates typing: sets the raw value and caret, then fires `input` like a browser. */
function type(input: HTMLInputElement, value: string, caret = value.length): void {
  input.value = value;
  input.setSelectionRange(caret, caret);
  input.dispatchEvent(new Event('input'));
}

describe('RutInputDirective with reactive forms', () => {
  let fixture: ComponentFixture<ReactiveHost>;
  let input: HTMLInputElement;
  let host: ReactiveHost;

  beforeEach(() => {
    fixture = TestBed.createComponent(ReactiveHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
    input = queryInput(fixture);
    input.focus();
  });

  it('formats while typing and writes the model layout', () => {
    type(input, '1234');
    expect(input.value).toBe('123-4');
    expect(host.control.value).toBe('123-4');

    type(input, '123456785');
    expect(input.value).toBe('12.345.678-5');
    expect(host.control.value).toBe('12345678-5');
    expect(host.control.valid).toBe(true);
  });

  it('keeps the caret after the edited character', () => {
    type(input, '1.234.567-8');
    // insert "9" right after "1.2" → raw "1.2934.567-8", caret 4
    type(input, '1.2934.567-8', 4);
    expect(input.value).toBe('12.934.567-8');
    expect(input.selectionStart).toBe(4);

    // backspace over the dash only moves the caret left of it
    type(input, '12.934.5678', 10);
    expect(input.value).toBe('12.934.567-8');
    expect(input.selectionStart).toBe(10);
  });

  it('renders model writes with the display style', () => {
    host.control.setValue('12345678-5');
    expect(input.value).toBe('12.345.678-5');
    host.control.setValue(null);
    expect(input.value).toBe('');
  });

  it('re-renders when displayStyle changes', () => {
    host.control.setValue('12345678-5');
    host.displayStyle.set('compact');
    fixture.detectChanges();
    expect(input.value).toBe('123456785');
  });

  it('honours modelStyle', () => {
    host.modelStyle.set('compact');
    fixture.detectChanges();
    type(input, '12.345.678-k');
    expect(host.control.value).toBe('12345678K');
    expect(host.control.errors?.['rut']).toMatchObject({ code: 'INVALID_DV' });
  });

  it('propagates disabled state and touched on blur', () => {
    host.control.disable();
    expect(input.disabled).toBe(true);
    host.control.enable();
    expect(input.disabled).toBe(false);

    expect(host.control.touched).toBe(false);
    input.dispatchEvent(new Event('blur'));
    expect(host.control.touched).toBe(true);
  });

  it('waits for IME composition to end before masking', () => {
    input.dispatchEvent(new CompositionEvent('compositionstart'));
    type(input, '123456785');
    expect(input.value).toBe('123456785');
    expect(host.control.value).toBeNull();
    input.dispatchEvent(new CompositionEvent('compositionend'));
    expect(input.value).toBe('12.345.678-5');
    expect(host.control.value).toBe('12345678-5');
  });

  it('does not move the caret of an unfocused field', () => {
    input.blur();
    input.value = '123456785';
    input.setSelectionRange(2, 2);
    input.dispatchEvent(new Event('input'));
    expect(input.value).toBe('12.345.678-5');
    expect(input.selectionStart).not.toBe(3);
  });
});

describe('RutInputDirective with ngModel', () => {
  it('formats the initial model value', async () => {
    const fixture = TestBed.createComponent(NgModelHost);
    fixture.detectChanges();
    await fixture.whenStable();
    const input = queryInput(fixture);
    expect(input.value).toBe('12.345.678-5');

    type(input, '1-9');
    expect(fixture.componentInstance.rut).toBe('1-9');
  });
});
