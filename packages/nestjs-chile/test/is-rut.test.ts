import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { IsRut, isRut } from '../src/class-validator/index.js';

class ClienteDto {
  @IsRut()
  rut!: unknown;

  @IsRut({ each: true, message: 'RUT inválido' })
  socios: unknown[] = [];
}

function dto(rut: unknown, socios: unknown[] = []): ClienteDto {
  return Object.assign(new ClienteDto(), { rut, socios });
}

describe('isRut', () => {
  it('accepts valid RUT strings only', () => {
    expect(isRut('12.345.678-5')).toBe(true);
    expect(isRut('12.345.678-9')).toBe(false);
    expect(isRut(123456785)).toBe(false);
    expect(isRut(null)).toBe(false);
  });
});

describe('@IsRut', () => {
  it('passes valid values', async () => {
    expect(await validate(dto('12.345.678-5', ['1-9', '123456785']))).toEqual([]);
  });

  it('reports the default message', async () => {
    const [error] = await validate(dto('12.345.678-9'));
    expect(error?.property).toBe('rut');
    expect(error?.constraints).toEqual({ isRut: 'rut must be a valid Chilean RUT' });
  });

  it('supports each and custom messages', async () => {
    const errors = await validate(dto('1-9', ['1-9', 'nope']));
    expect(errors).toHaveLength(1);
    expect(errors[0]?.constraints).toEqual({ isRut: 'RUT inválido' });
  });
});
