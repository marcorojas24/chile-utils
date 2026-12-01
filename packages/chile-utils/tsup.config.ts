import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'rut/index': 'src/rut/index.ts',
    'rut/testing': 'src/rut/testing.ts',
    'moneda/index': 'src/moneda/index.ts',
    'feriados/index': 'src/feriados/index.ts',
    'territorio/index': 'src/territorio/index.ts',
  },
  format: ['esm', 'cjs'],
  target: 'es2020',
  platform: 'neutral',
  dts: { compilerOptions: { composite: false } },
  tsconfig: 'tsconfig.build.json',
  splitting: true,
  treeshake: true,
  sourcemap: true,
  clean: true,
  minify: false,
});
