import { describe, expect, test } from '@jest/globals';
import { comoReferencia } from '../../src/services/referencia.js';
import { NotFoundError } from '../../src/errors/NotFoundError.js';
import { ReferenciaInexistenteError } from '../../src/errors/ReferenciaInexistenteError.js';

describe('comoReferencia', () => {
  test('devuelve lo que encuentra la búsqueda', async () => {
    await expect(comoReferencia(async () => 'proyecto')).resolves.toBe('proyecto');
  });

  test('convierte el NotFoundError en un 422 conservando el mensaje', async () => {
    const buscar = async () => {
      throw new NotFoundError('No existe el proyecto con el id 99');
    };

    const error = await comoReferencia(buscar).catch((e) => e);

    expect(error).toBeInstanceOf(ReferenciaInexistenteError);
    expect(error.statusCode).toBe(422);
    expect(error.message).toBe('No existe el proyecto con el id 99');
  });

  test('deja pasar cualquier otro error sin convertirlo', async () => {
    const falla = new Error('se cayó la base');

    await expect(
      comoReferencia(async () => {
        throw falla;
      })
    ).rejects.toBe(falla);
  });
});
