# @planofocal/ngx-chile

Angular 17+ adapters for [`@planofocal/chile-utils`](https://www.npmjs.com/package/@planofocal/chile-utils): standalone RUT
validator and input mask, plus `rut`, `clp`, `uf` and `utm` pipes.

```ts
import { CHILE_FORMS, CHILE_PIPES, rutValidator } from '@planofocal/ngx-chile';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, CHILE_FORMS, CHILE_PIPES],
  template: `
    <input [formControl]="rut" chRutInput />
    {{ total | clp }} · {{ monto | uf }}
  `,
})
export class ClienteComponent {
  rut = new FormControl('', [Validators.required, rutValidator]);
}
```

Built with Angular 17 in partial-Ivy format and tested against Angular 17 and the latest
major (sources in JIT and the linked build output).

Full documentation: https://marcorojas24.github.io/chile-utils/
