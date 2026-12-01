---
layout: home
hero:
  name: chile-utils
  text: Chilean utilities for TypeScript
  tagline: RUT, CLP/UF/UTM, feriados and comunas, verified against official sources. Zero dependencies, with Angular and NestJS adapters.
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: Data sources
      link: /guide/sources
features:
  - title: RUT
    details: Parse, validate, format and mask RUT/RUN as you type, with typed error codes and no exceptions on validation paths.
  - title: CLP, UF, UTM
    details: es-CL formatting identical on every engine, and exact BigInt conversions without floating-point drift.
  - title: Feriados
    details: Every rule cites its law. Moved holidays, solstice, election days and regional holidays, 2024–2099.
  - title: Territorio
    details: 16 regiones, 56 provincias and 346 comunas generated from SUBDERE's official file, checked by SHA-256.
  - title: Angular 17+
    details: Standalone validator, RUT input mask (ControlValueAccessor) and pipes.
  - title: NestJS 10+
    details: ParseRutPipe, @IsRut and an IndicadoresModule for UF, UTM, dólar and euro.
---
