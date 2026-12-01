// CommonJS counterpart of smoke.mjs. With NestJS 12 (ESM-only) this relies on Node's
// require(esm), available from Node 20.19 / 22.12.
require('reflect-metadata');
const assert = require('node:assert/strict');
const {
  ParseRutPipe,
  IndicadoresService,
  InMemoryIndicadoresCache,
} = require('@planofocal/nestjs-chile');
const { isRut } = require('@planofocal/nestjs-chile/class-validator');

assert.equal(new ParseRutPipe({ style: 'dots' }).transform('123456785'), '12.345.678-5');
assert.equal(isRut('1-9'), true);
assert.equal(typeof IndicadoresService, 'function');
assert.equal(new InMemoryIndicadoresCache().size, 0);

console.log('nestjs-chile CJS smoke OK');
