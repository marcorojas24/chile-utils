# Design principles

- **Official data only.** Holidays cite the law that creates them, election days cite the
  Dirección del Trabajo ruling, and the territorial dataset is generated from SUBDERE's
  file and checked by hash. Nothing is typed from memory. See [Data sources](./sources).
- **Zero runtime dependencies in the core**, tree-shakeable subpath exports, ESM + CJS.
- **No exceptions on validation paths.** `parseRut` and `parseCLP` return a
  `Result` (`{ ok: true, value } | { ok: false, error }`) with a typed error `code`.
  Functions that format a value you claim is valid (`formatRut`, `formatCLP`) throw.
- **Deterministic everywhere.** Money is formatted by our own es-CL implementation (tested
  for parity with `Intl` in Node, Chromium, Firefox and WebKit) so output does not depend on
  the ICU build. Dates are plain `YYYY-MM-DD` calendar dates: no time-zone surprises.
- **Shared logic lives in the core.** The RUT input mask (`maskRut`) is framework-agnostic;
  the Angular directive is a thin wrapper, and React or Vue code can use the same function.
- **Adapters stay thin and compatible.** The Angular package is compiled with Angular 17 and
  tested on the latest major; the NestJS package is tested on 10, 11 and the latest.
