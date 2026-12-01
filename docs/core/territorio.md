# Territorio

Regiones, provincias and comunas with their official _Códigos Únicos Territoriales_ (CUT),
generated from SUBDERE's file (see [Data sources](/guide/sources)).

```ts
import {
  getRegiones,
  getRegion,
  getProvinciasByRegion,
  getComunasByRegion,
  getComunasByProvincia,
  getComuna,
  findComuna,
  searchComunas,
  territorioSource,
} from '@planofocal/chile-utils/territorio';
```

```ts
getRegiones().length; // 16, ordered by code
getRegiones({ order: 'geographic' })[0].name; // 'Arica y Parinacota' (north to south)
getRegion('13'); // { code: '13', name: 'Metropolitana de Santiago', abbreviation: 'RM' }

getComuna(13101); // { code: '13101', name: 'Santiago', provinciaCode: '131', regionCode: '13' }
findComuna('ñuñoa'); // by name, ignoring case and accents → Ñuñoa (13120)
searchComunas('san', { limit: 3 }).map((c) => c.name);
// ['San Antonio', 'San Bernardo', 'San Carlos']   exact > prefix > word match

getComunasByRegion('13').length; // comunas of the Región Metropolitana
territorioSource.sha256; // hash of the official workbook the data came from
```

All returned arrays and objects are frozen. Codes are strings (`'05'`, `'13101'`), and
numeric codes are accepted as input (`getRegion(5)`).
