# Resumen en español

**chile-utils** reúne utilidades chilenas para TypeScript, verificadas contra fuentes
oficiales:

- **RUT:** validar, normalizar, formatear y aplicar máscara mientras se escribe, con
  códigos de error tipados.
- **Moneda:** formato de CLP, UF y UTM idéntico en todos los navegadores y en Node, y
  conversiones exactas con BigInt.
- **Feriados:** cada regla cita su ley (BCN LeyChile); incluye feriados trasladables,
  solsticio, días de elecciones y feriados regionales, de 2024 a 2099.
- **Territorio:** 16 regiones, 56 provincias y 346 comunas generadas desde el archivo
  oficial de la SUBDERE y verificadas por SHA-256.

Paquetes:

- `@planofocal/chile-utils`: el núcleo, sin dependencias.
- `@planofocal/ngx-chile`: validador, máscara de RUT y pipes para Angular 17 o superior.
- `@planofocal/nestjs-chile`: `ParseRutPipe`, `@IsRut` y un módulo de indicadores (UF, UTM,
  dólar, euro) para NestJS 10 o superior.

```sh
npm install @planofocal/chile-utils
```

¿Encontraste un feriado o una comuna incorrecta? Abre un issue con la fuente oficial.
