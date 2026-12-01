import {
  BadRequestException,
  Controller,
  Get,
  HttpException,
  Param,
  Query,
  type INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ParseRutPipe } from '../src/index.js';

describe('ParseRutPipe', () => {
  it('normalises every layout to the dash style by default', () => {
    const pipe = new ParseRutPipe();
    for (const input of ['12.345.678-5', '12345678-5', '123456785', ' 12.345.678-5 ']) {
      expect(pipe.transform(input)).toBe('12345678-5');
    }
  });

  it('honours the style option', () => {
    expect(new ParseRutPipe({ style: 'dots' }).transform('123456785')).toBe('12.345.678-5');
    expect(new ParseRutPipe({ style: 'compact' }).transform('12.345.678-5')).toBe('123456785');
  });

  it('rejects invalid input with a 400 carrying the core error code', () => {
    const pipe = new ParseRutPipe();
    try {
      pipe.transform('12.345.678-9', { type: 'param', data: 'rut' });
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(BadRequestException);
      expect((error as BadRequestException).getResponse()).toMatchObject({
        statusCode: 400,
        code: 'INVALID_DV',
        message: expect.stringMatching(/^rut: /) as unknown,
      });
    }
    expect(() => pipe.transform(123456785)).toThrow(BadRequestException);
    expect(() => pipe.transform(undefined)).toThrow(BadRequestException);
  });

  it('lets empty values through when optional', () => {
    const pipe = new ParseRutPipe({ optional: true });
    expect(pipe.transform(undefined)).toBeUndefined();
    expect(pipe.transform(null)).toBeUndefined();
    expect(pipe.transform('')).toBeUndefined();
    expect(() => pipe.transform('1-1')).toThrow(BadRequestException);
  });

  it('uses a custom exceptionFactory', () => {
    const pipe = new ParseRutPipe({
      exceptionFactory: (error) => new HttpException(error.code, 422),
    });
    expect(() => pipe.transform('x')).toThrow(HttpException);
  });
});

@Controller('clientes')
class ClientesController {
  @Get(':rut')
  find(@Param('rut', ParseRutPipe) rut: string): { rut: string } {
    return { rut };
  }

  @Get()
  list(@Query('rut', new ParseRutPipe({ optional: true, style: 'dots' })) rut?: string): {
    rut: string | null;
  } {
    return { rut: rut ?? null };
  }
}

describe('ParseRutPipe inside a Nest application', () => {
  let app: INestApplication;
  let baseUrl: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ClientesController],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.listen(0, '127.0.0.1');
    baseUrl = await app.getUrl();
  });

  afterAll(async () => {
    await app.close();
  });

  it('is instantiated by the container when referenced by class', async () => {
    const response = await fetch(`${baseUrl}/clientes/12.345.678-5`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ rut: '12345678-5' });
  });

  it('answers 400 with the error code', async () => {
    const response = await fetch(`${baseUrl}/clientes/12.345.678-9`);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: 'INVALID_DV' });
  });

  it('supports optional query parameters', async () => {
    expect(await (await fetch(`${baseUrl}/clientes`)).json()).toEqual({ rut: null });
    expect(await (await fetch(`${baseUrl}/clientes?rut=123456785`)).json()).toEqual({
      rut: '12.345.678-5',
    });
  });
});
