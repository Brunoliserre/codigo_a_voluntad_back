import { describe, expect, jest, test, beforeEach } from '@jest/globals';
import { z } from 'zod';
import { errorHandler } from '../../src/middlewares/error-handler.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { ReferenciaInexistenteError } from '../../src/errors/ReferenciaInexistenteError.js';
import { MetodoNoPermitidoError } from '../../src/errors/MetodoNoPermitidoError.js';
import { NoAutenticadoError } from '../../src/errors/NoAutenticadoError.js';
import { SinPermisoError } from '../../src/errors/SinPermisoError.js';

const schema = z.strictObject({
  titulo: z.string(),
  compromiso: z.strictObject({ cantidad: z.number() }),
});

const datosValidos = () => ({ titulo: 'Sitio web', compromiso: { cantidad: 5 } });

// Ejecuta el handler con un res falso y devuelve lo que respondió
const responderA = (err) => {
  const res = {
    headersSent: false,
    status: jest.fn().mockReturnThis(),
    set: jest.fn().mockReturnThis(),
    json: jest.fn(),
  };
  errorHandler(err, {}, res, jest.fn());
  return { codigo: res.status.mock.calls[0][0], cuerpo: res.json.mock.calls[0][0], res };
};

const errorDeZod = (datos) => schema.safeParse(datos).error;

describe('errorHandler con errores de validación (ZodError)', () => {
  test('responde 400 con status fail y timestamp ISO', () => {
    const { codigo, cuerpo } = responderA(errorDeZod({}));

    expect(codigo).toBe(400);
    expect(cuerpo.status).toBe('fail');
    expect(cuerpo.codigo).toBe('DATOS_INVALIDOS');
    expect(new Date(cuerpo.timestamp).toISOString()).toBe(cuerpo.timestamp);
  });

  test('message informa el primer error y errores[] informa todos', () => {
    const { cuerpo } = responderA(errorDeZod({ compromiso: { cantidad: 'x' } }));

    expect(cuerpo.message).toMatch(/^Error en el campo 'titulo': /);
    expect(cuerpo.errores).toEqual([
      { campo: 'titulo', mensaje: expect.any(String) },
      { campo: 'compromiso.cantidad', mensaje: expect.any(String) },
    ]);
  });

  test('un campo desconocido en la raíz se informa por su nombre', () => {
    const { cuerpo } = responderA(errorDeZod({ ...datosValidos(), habilidades: [1] }));

    expect(cuerpo.message).toMatch(/^Error en el campo 'habilidades': /);
    expect(cuerpo.errores).toEqual([{ campo: 'habilidades', mensaje: expect.any(String) }]);
  });

  test('un campo desconocido anidado se informa con su ruta completa', () => {
    const datos = { titulo: 'Sitio web', compromiso: { cantidad: 5, extra: true } };

    const { cuerpo } = responderA(errorDeZod(datos));

    expect(cuerpo.message).toMatch(/^Error en el campo 'compromiso.extra': /);
    expect(cuerpo.errores).toEqual([{ campo: 'compromiso.extra', mensaje: expect.any(String) }]);
  });

  test('varios campos desconocidos se informan juntos, no como una ruta', () => {
    const { cuerpo } = responderA(errorDeZod({ ...datosValidos(), uno: 1, dos: 2 }));

    expect(cuerpo.errores).toEqual([{ campo: 'uno, dos', mensaje: expect.any(String) }]);
  });

  test('si el error no es de un campo (ej: no llegó body) el message no nombra un campo', () => {
    const { cuerpo } = responderA(errorDeZod(undefined));

    expect(cuerpo.message).not.toMatch(/^Error en el campo/);
    expect(cuerpo.message).not.toBe('');
  });
});

describe('errorHandler con errores de negocio (AppError)', () => {
  test('responde con el status code del error y su mensaje', () => {
    const { codigo, cuerpo } = responderA(new NotFoundError('No existe el proyecto con el id 99'));

    expect(codigo).toBe(404);
    expect(cuerpo.status).toBe('fail');
    expect(cuerpo.codigo).toBe('NO_ENCONTRADO');
    expect(cuerpo.message).toBe('No existe el proyecto con el id 99');
    expect(new Date(cuerpo.timestamp).toISOString()).toBe(cuerpo.timestamp);
  });

  test('una referencia inexistente en el body responde 422 con status fail', () => {
    const { codigo, cuerpo } = responderA(
      new ReferenciaInexistenteError('No existe el proyecto con el id 99')
    );

    expect(codigo).toBe(422);
    expect(cuerpo.status).toBe('fail');
    expect(cuerpo.codigo).toBe('REFERENCIA_INEXISTENTE');
    expect(cuerpo.message).toBe('No existe el proyecto con el id 99');
  });

  test.each([
    [
      new NoAutenticadoError(),
      401,
      'NO_AUTENTICADO',
      'Tenés que iniciar sesión para acceder a este recurso',
    ],
    [new SinPermisoError(), 403, 'SIN_PERMISO', 'No tenés permiso para realizar esta acción'],
  ])('%p responde %i con status fail', (error, statusEsperado, codigoEsperado, mensaje) => {
    const { codigo, cuerpo } = responderA(error);

    expect(codigo).toBe(statusEsperado);
    expect(cuerpo.status).toBe('fail');
    expect(cuerpo.codigo).toBe(codigoEsperado);
    expect(cuerpo.message).toBe(mensaje);
  });

  test('un método no permitido responde 405 y copia el header Allow', () => {
    const { codigo, res } = responderA(new MetodoNoPermitidoError('DELETE', 'GET, POST'));

    expect(codigo).toBe(405);
    expect(res.set).toHaveBeenCalledWith({ Allow: 'GET, POST' });
  });

  test('un error sin headers no toca los headers de la respuesta', () => {
    const { res } = responderA(new NotFoundError('No existe'));

    expect(res.set).not.toHaveBeenCalled();
  });

  test('no incluye errores[] porque no es un error de validación', () => {
    const { cuerpo } = responderA(new NotFoundError('No existe'));

    expect(cuerpo.errores).toBeUndefined();
  });
});

describe('errorHandler con errores HTTP de librerías', () => {
  test('un JSON malformado responde 400', () => {
    // Así llega el error que tira express.json() con un body roto
    const error = Object.assign(new SyntaxError('Unexpected token'), {
      status: 400,
      type: 'entity.parse.failed',
    });

    const { codigo, cuerpo } = responderA(error);

    expect(codigo).toBe(400);
    expect(cuerpo.status).toBe('fail');
    expect(cuerpo.codigo).toBe('JSON_INVALIDO');
  });

  test('otro error HTTP de una librería responde con el código genérico del pedido', () => {
    const error = Object.assign(new Error('request entity too large'), {
      status: 413,
      type: 'entity.too.large',
    });

    const { codigo, cuerpo } = responderA(error);

    expect(codigo).toBe(413);
    expect(cuerpo.codigo).toBe('PEDIDO_INVALIDO');
  });
});

describe('errorHandler con errores inesperados', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  test('responde 500 con status error', () => {
    const { codigo, cuerpo } = responderA(new TypeError('Cannot read properties of undefined'));

    expect(codigo).toBe(500);
    expect(cuerpo.status).toBe('error');
    expect(cuerpo.codigo).toBe('ERROR_INTERNO');
  });

  test('no revela el mensaje ni el stack del error original', () => {
    const { cuerpo } = responderA(new TypeError('Cannot read properties of undefined'));

    expect(cuerpo.message).not.toMatch(/Cannot read properties/);
    expect(JSON.stringify(cuerpo)).not.toMatch(/at .*\.js/);
  });

  test('loguea el error para poder diagnosticarlo', () => {
    responderA(new Error('algo raro'));

    expect(console.error).toHaveBeenCalled();
  });
});

describe('errorHandler con la respuesta ya enviada', () => {
  test('delega en Express en vez de intentar responder de nuevo', () => {
    const res = { headersSent: true, status: jest.fn(), json: jest.fn() };
    const next = jest.fn();
    const error = new Error('falló a mitad de la respuesta');

    errorHandler(error, {}, res, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(res.status).not.toHaveBeenCalled();
  });
});
