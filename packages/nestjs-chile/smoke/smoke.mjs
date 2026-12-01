// Runs the built ESM output through Node itself (no bundler, no TS) with the installed
// NestJS major. Usage: node smoke/smoke.mjs (after `pnpm build`).
import 'reflect-metadata';
import assert from 'node:assert/strict';
import { Test } from '@nestjs/testing';
import { IndicadoresModule, IndicadoresService, ParseRutPipe } from '@planofocal/nestjs-chile';
import { IsRut, isRut } from '@planofocal/nestjs-chile/class-validator';
import { validate } from 'class-validator';

assert.equal(new ParseRutPipe().transform('12.345.678-5'), '12345678-5');
assert.equal(isRut('12.345.678-5'), true);

class Dto {
  rut = 'nope';
}
IsRut()(Dto.prototype, 'rut');
assert.equal((await validate(new Dto())).length, 1);

const provider = {
  name: 'smoke',
  fetch: (indicador, date) => Promise.resolve({ indicador, date, value: 40000, source: 'smoke' }),
};
const moduleRef = await Test.createTestingModule({
  imports: [IndicadoresModule.forRoot({ provider, today: () => '2026-11-27' })],
}).compile();
assert.equal(await moduleRef.get(IndicadoresService).ufToClp(2), 80000);

console.log('nestjs-chile ESM smoke OK');
