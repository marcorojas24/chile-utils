# Feriados

```ts
import {
  getFeriados,
  getFeriadosOn,
  isFeriado,
  isDiaHabil,
  addDiasHabiles,
  todayInChile,
  isCalendarDate,
  FERIADOS_MIN_YEAR,
  FERIADOS_MAX_YEAR,
} from '@planofocal/chile-utils/feriados';
```

Supported years: `FERIADOS_MIN_YEAR` (2024) to `FERIADOS_MAX_YEAR` (2099). Earlier years
throw a `RangeError` instead of silently returning incomplete data.

## Holidays of a year

```ts
getFeriados(2025).slice(0, 3);
// [
//   { date: '2025-01-01', name: 'Año Nuevo', type: 'civil', irrenunciable: true,
//     scope: 'nacional', territories: [], law: 'Ley 2.977; Ley 19.973' },
//   { date: '2025-04-18', name: 'Viernes Santo', law: 'Ley 2.977', … },
//   { date: '2025-04-19', name: 'Sábado Santo', law: 'Ley 2.977', … },
// ]
```

Each `Feriado` carries the `law` that establishes it, whether it is `irrenunciable` for
retail workers, its `scope` (`nacional`, `regional`, `comunal`) and, for holidays moved by
law (San Pedro y San Pablo, 12 de octubre, 31 de octubre), the original date in `movedFrom`.

## Regional and comunal holidays

By default only national holidays are returned. Pass a territory code (2-digit región or
5-digit comuna, see [Territorio](./territorio)) to include local ones; a comuna inherits
its región's holidays.

```ts
getFeriadosOn('2025-06-07', { territory: '15' }); // Asalto y Toma del Morro de Arica
getFeriados(2025, { territory: '16101' }); // Chillán: national + 20 August
getFeriados(2025, { allTerritories: true }); // every holiday, any scope
```

## Business days

```ts
isFeriado('2025-06-20'); // true (Día de los Pueblos Indígenas)
isDiaHabil('2025-09-19'); // false
addDiasHabiles('2025-09-17', 1); // '2025-09-22'
addDiasHabiles('2025-09-22', -1); // '2025-09-17'
isDiaHabil('2025-09-27', { saturdayIsBusinessDay: true }); // true (a regular Saturday)
```

Dates are `YYYY-MM-DD` strings or `Date` objects (read in UTC). To get "today" in Chile's
time zone, use `todayInChile()`:

```ts
todayInChile(new Date('2025-06-21T02:42:00Z')); // '2025-06-20'
```
