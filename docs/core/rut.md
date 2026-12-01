# RUT

```ts
import {
  parseRut,
  validateRut,
  formatRut,
  cleanRut,
  computeDv,
  formatRutPartial,
  maskRut,
  InvalidRutError,
} from '@planofocal/chile-utils/rut';
```

## Validate and parse

```ts
validateRut('12.345.678-5'); // true — dots, dash-only and compact layouts are accepted
validateRut('12.345.678-9'); // false

parseRut('12.345.678-5');
// { ok: true, value: { body: 12345678, dv: '5' } }
parseRut('12.345.678-9');
// { ok: false, error: { code: 'INVALID_DV', message: 'RUT check digit does not match' } }
```

Error codes: `EMPTY`, `INVALID_CHARACTER`, `INVALID_FORMAT`, `TOO_SHORT`, `TOO_LONG`,
`INVALID_DV`. `parseRut` never throws, also for `null`, numbers or other untyped input.

## Format

```ts
formatRut('123456785'); // '12.345.678-5'
formatRut('12.345.678-5', { style: 'dash' }); // '12345678-5'
formatRut({ body: 12345678, dv: '5' }, { style: 'compact' }); // '123456785'
formatRut('12.345.678-9'); // throws InvalidRutError (code 'INVALID_DV')

cleanRut(' 12.345.678-k '); // '12345678K'
computeDv(12345678); // '5'
```

## Input masks

`formatRutPartial` formats whatever has been typed so far without validating, and
`maskRut` also maps the caret so it stays after the character being edited. Use them to
build a mask in any framework; `@planofocal/ngx-chile` does exactly this.

```ts
formatRutPartial('1234'); // '123-4'
maskRut('1234567', 7); // { value: '123.456-7', caret: 9 }

// e.g. in a plain input listener
input.addEventListener('input', () => {
  const { value, caret } = maskRut(input.value, input.selectionStart ?? input.value.length);
  input.value = value;
  input.setSelectionRange(caret, caret);
});
```

## Test data

```ts
import { generateRut } from '@planofocal/chile-utils/rut/testing';

generateRut(); // a random valid RUT, e.g. '7.654.321-6'
generateRut({ min: 50_000_000, style: 'dash' }); // a company-range RUT
```
