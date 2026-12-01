'use strict';
const assert = require('node:assert/strict');
const { validateRut, InvalidRutError, formatRut } = require('@planofocal/chile-utils/rut');
const { formatCLP } = require('@planofocal/chile-utils/moneda');
const { isFeriado } = require('@planofocal/chile-utils/feriados');
const root = require('@planofocal/chile-utils');

assert.equal(validateRut('12.345.678-5'), true);
assert.throws(() => formatRut('1-1'), InvalidRutError);
assert.throws(() => root.formatRut('1-1'), root.InvalidRutError, 'error class must be shared');
assert.equal(formatCLP(-1234), '$-1.234');
assert.equal(isFeriado('2025-09-18'), true);
console.log(`CJS smoke OK on Node ${process.version}`);
