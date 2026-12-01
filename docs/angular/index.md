# Angular · @planofocal/ngx-chile

```sh
npm install @planofocal/ngx-chile
```

Supports Angular 17 to 22. Every declaration is standalone; `CHILE_FORMS` and `CHILE_PIPES`
group them for a component's `imports`.

## RUT field: mask + validation

```ts
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { CHILE_FORMS, rutValidator } from '@planofocal/ngx-chile';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, CHILE_FORMS],
  template: `
    <input [formControl]="rut" chRutInput autocomplete="off" />
    @if (rut.hasError('rut')) {
      <small>RUT inválido ({{ rut.getError('rut').code }})</small>
    }
  `,
})
export class RutFieldComponent {
  readonly rut = new FormControl('', [Validators.required, rutValidator]);
}
```

- **`chRutInput`** (`input[chRutInput]`) formats while typing (`12.345.678-5`), keeps the
  caret in place and writes a normalised value to the model (`12345678-5`). Inputs:
  `displayStyle` (default `'dots'`) and `modelStyle` (default `'dash'`). It waits for IME
  composition to end and only moves the caret of the focused field.
- **`rutValidator`** returns `{ rut: { code, message } }` with the core's error code.
  Empty values are valid, as with Angular's built-in validators: add `Validators.required`.
- **`chRut`** is the template-driven version: `<input name="rut" ngModel chRutInput chRut />`.
  Bind `[chRut]="false"` to turn it off.

## Pipes

```html
{{ '123456785' | rut }}
<!-- 12.345.678-5 -->
{{ cliente.rut | rut: 'dash' }}
<!-- 12345678-5 -->
{{ total | clp }}
<!-- $1.234.567 -->
{{ monto | uf }}
<!-- UF 1.234,50 -->
{{ monto | uf: { decimals: 4 } }}
<!-- UF 1.234,5000 -->
{{ multa | utm }}
<!-- UTM 1,50 -->
```

`null` and `undefined` render as nothing. The `rut` pipe leaves invalid strings untouched;
the money pipes throw on non-finite numbers, like Angular's own number pipes.

## Compatibility

The package is compiled with Angular 17 in partial-Ivy format, so every later Angular
version links it. CI runs the test suite against Angular 17 and the latest major, both from
the sources and from the linked build output.
