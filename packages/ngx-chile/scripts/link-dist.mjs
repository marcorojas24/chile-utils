// Runs the Angular linker (from whichever @angular/compiler-cli is installed) over the
// partially compiled FESM bundle, exactly like an application build would. Used by CI to
// prove that the library built with Angular 17 links and works on newer majors.
//
// Usage: node scripts/link-dist.mjs   (after `pnpm build`)
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { transformAsync } from '@babel/core';
import { ConsoleLogger, LogLevel, NodeJSFileSystem } from '@angular/compiler-cli';
import { createEs2015LinkerPlugin } from '@angular/compiler-cli/linker/babel';

const input = fileURLToPath(new URL('../dist/fesm2022/planofocal-ngx-chile.mjs', import.meta.url));
const output = fileURLToPath(new URL('../dist-linked/index.mjs', import.meta.url));

const result = await transformAsync(await readFile(input, 'utf8'), {
  filename: input,
  configFile: false,
  babelrc: false,
  plugins: [
    createEs2015LinkerPlugin({
      fileSystem: new NodeJSFileSystem(),
      logger: new ConsoleLogger(LogLevel.warn),
      linkerJitMode: false,
    }),
  ],
});
if (!result?.code || result.code.includes('ɵɵngDeclare')) {
  throw new Error('Linking failed: partial declarations remain in the output.');
}
await mkdir(new URL('../dist-linked/', import.meta.url), { recursive: true });
await writeFile(output, result.code);
console.log(`Linked ${input} → ${output}`);
