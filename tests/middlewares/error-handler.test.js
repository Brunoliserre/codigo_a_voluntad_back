import { describe, expect, jest, test } from '@jest/globals';
import { z } from 'zod';
import { errorHandler } from '../../src/middlewares/error-handler.js';

const schema = z.strictObject({
  titulo: z.string(),
  compromiso: z.strictObject({ cantidad: z.number() }),
});

const datosValidos = () => ({ titulo: 'Sitio web', compromiso: { cantidad: 5 } });

// Ejecuta el handler con un res falso y devuelve lo que respondió
const responderA = (err) => {
  const res = { headersSent: false, status: jest.fn().mockReturnThis(), json: jest.fn() };
  errorHandler(err, {}, res, jest.fn());
  return { codigo: res.status.mock.calls[0][0], cuerpo: res.json.mock.calls[0][0] };
};

const errorDeZod = (datos) => schema.safeParse(datos).error;

describe('errorHandler con errores de validación (ZodError)', () => {
  test('responde 400 con status fail y timestamp ISO', () => {
    const { codigo, cuerpo } = responderA(errorDeZod({}));

    expect(codigo).toBe(400);
    expect(cuerpo.status).toBe('fail');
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
