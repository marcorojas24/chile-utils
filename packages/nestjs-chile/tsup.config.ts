import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'class-validator/index': 'src/class-validator/index.ts',
  },
  format: ['esm', 'cjs'],
  target: 'es2022',
  platform: 'node',
  dts: { compilerOptions: { composite: false } },
  tsconfig: 'tsconfig.build.json',
  // Peers and the core stay external: the app provides a single copy of each.
  external: [/^@nestjs\//, 'class-validator', /^@planofocal\/chile-utils/],
  splitting: true,
  treeshake: true,
  sourcemap: true,
  clean: true,
});
