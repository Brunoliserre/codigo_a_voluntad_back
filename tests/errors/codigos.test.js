import { readdirSync } from 'node:fs';
import { describe, expect, test } from '@jest/globals';
import { Codigo } from '../../src/errors/codigos.js';
import { PostulacionNoPermitidaError } from '../../src/errors/PostulacionNoPermitidaError.js';
import { ProyectoModificadoError } from '../../src/errors/ProyectoModificadoError.js';

// Los códigos de error son contrato con el front: tienen que ser únicos, estar en el catálogo y no
// quedar huérfanos cuando se borra el error que los usaba.

const CARPETA = new URL('../../src/errors/', import.meta.url);
const NO_SON_ERRORES = ['AppError.js', 'codigos.js', 'PostulacionNoPermitidaError.js'];

const instanciarTodos = async () => {
  const archivos = readdirSync(CARPETA).filter((a) => !NO_SON_ERRORES.includes(a));
  return Promise.all(
    archivos.map(async (archivo) => {
      const modulo = await import(new URL(archivo, CARPETA));
      const [Clase] = Object.values(modulo);
      return new Clase();
    })
  );
};

describe('códigos de error', () => {
  test('cada error declara un código del catálogo', async () => {
    const errores = await instanciarTodos();

    for (const error of errores) {
      expect(Object.values(Codigo)).toContain(error.codigo);
    }
  });

  test('no hay dos clases de error con el mismo código', async () => {
    const codigos = (await instanciarTodos()).map((e) => e.codigo);

    expect(new Set(codigos).size).toBe(codigos.length);
  });

  test('cada valor del catálogo coincide con su nombre', () => {
    for (const [nombre, valor] of Object.entries(Codigo)) {
      expect(valor).toBe(nombre);
    }
  });

  test('todo código del catálogo lo usa una clase o el handler: no quedan códigos huérfanos', async () => {
    const deClases = (await instanciarTodos()).map((e) => e.codigo);
    // Los emite el error handler (JSON, pedido de librería, 500) o PostulacionNoPermitidaError
    const delHandlerYPostulaciones = [
      Codigo.JSON_INVALIDO,
      Codigo.PEDIDO_INVALIDO,
      Codigo.ERROR_INTERNO,
      Codigo.POSTULACION_EN_CURSO,
      Codigo.POSTULACION_RECHAZADA,
      Codigo.POSTULACION_DADA_DE_BAJA,
    ];

    expect([...deClases, ...delHandlerYPostulaciones].sort()).toEqual(Object.values(Codigo).sort());
  });

  test('PostulacionNoPermitidaError lleva el código que se le pasa', () => {
    const error = new PostulacionNoPermitidaError('x', Codigo.POSTULACION_RECHAZADA);

    expect(error.codigo).toBe('POSTULACION_RECHAZADA');
    expect(error.statusCode).toBe(409);
  });

  test('una edición simultánea del proyecto responde 409 con PROYECTO_MODIFICADO', () => {
    const error = new ProyectoModificadoError('p-1');

    expect(error.codigo).toBe('PROYECTO_MODIFICADO');
    expect(error.statusCode).toBe(409);
  });

  test('un error sin código no se puede crear', () => {
    expect(() => new PostulacionNoPermitidaError('x')).toThrow(TypeError);
  });
});
