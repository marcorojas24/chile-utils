// Runtime smoke test of the BUILT package (dist/), run with plain `node` on every Node
// version we support at runtime (18, 20, 22, 24), including those the dev tooling no
// longer runs on. Uses only node:assert so it has no dependencies.
import assert from 'node:assert/strict';
import { validateRut, formatRut, parseRut } from '@planofocal/chile-utils/rut';
import { generateRut } from '@planofocal/chile-utils/rut/testing';
import { formatCLP, formatUF, clpToUf } from '@planofocal/chile-utils/moneda';
import { getFeriados, addDiasHabiles } from '@planofocal/chile-utils/feriados';
import { findComuna, getRegiones } from '@planofocal/chile-utils/territorio';
import * as root from '@planofocal/chile-utils';

assert.equal(validateRut('12.345.678-5'), true);
assert.equal(formatRut('123456785'), '12.345.678-5');
assert.deepEqual(parseRut('6-k'), { ok: true, value: { body: 6, dv: 'K' } });
assert.equal(validateRut(generateRut()), true);
assert.equal(formatCLP(1234567), '$1.234.567');
assert.equal(formatUF(1.005), 'UF 1,01');
assert.equal(clpToUf(1_000_000, 39643.59), 25.22);
assert.equal(getFeriados(2025).length, 19);
assert.equal(addDiasHabiles('2025-09-17', 1), '2025-09-22');
assert.equal(getRegiones().length, 16);
assert.equal(findComuna('nunoa')?.code, '13120');
assert.equal(root.formatRut, formatRut, 'barrel and subpath must share module instances');
console.log(`ESM smoke OK on Node ${process.version}`);
