import { describe, expect, test } from '@jest/globals';
import { crearHabilidadSchema } from '../../src/schemas/habilidad.schema.js';

const datosHabilidad = (extra = {}) => ({
  titulo: 'Desarrollo Web React',
  descripcion: 'Desarrollo de interfaces con React',
  ...extra,
});

// Devuelve [campo, mensaje] de cada problema, para comparar todos los errores juntos
const erroresDe = (datos) =>
  crearHabilidadSchema
    .safeParse(datos)
    .error.issues.map((issue) => [issue.path.join('.'), issue.message]);

describe('crearHabilidadSchema', () => {
  test('acepta una habilidad válida', () => {
    expect(crearHabilidadSchema.parse(datosHabilidad())).toEqual(datosHabilidad());
  });

  test('recorta los espacios de los textos', () => {
    const habilidad = crearHabilidadSchema.parse(datosHabilidad({ titulo: '  Desarrollo Web  ' }));

    expect(habilidad.titulo).toBe('Desarrollo Web');
  });

  test('falla si falta el título', () => {
    expect(erroresDe(datosHabilidad({ titulo: undefined }))).toEqual([
      ['titulo', 'Es obligatorio'],
    ]);
  });

  test('falla si falta la descripción', () => {
    expect(erroresDe(datosHabilidad({ descripcion: undefined }))).toEqual([
      ['descripcion', 'Es obligatorio'],
    ]);
  });

  test('falla si el título está vacío', () => {
    expect(erroresDe(datosHabilidad({ titulo: '   ' }))).toEqual([
      ['titulo', 'No puede estar vacío'],
    ]);
  });

  test('falla si el título no es un texto', () => {
    expect(erroresDe(datosHabilidad({ titulo: 12345 }))).toEqual([['titulo', 'Debe ser un texto']]);
  });

  test('informa todos los errores juntos, no solo el primero', () => {
    expect(erroresDe({})).toEqual([
      ['titulo', 'Es obligatorio'],
      ['descripcion', 'Es obligatorio'],
    ]);
  });

  test('rechaza que el cliente envíe el código, que lo genera el sistema', () => {
    const resultado = crearHabilidadSchema.safeParse(datosHabilidad({ codigo: 'mi_codigo' }));

    expect(resultado.success).toBe(false);
    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['codigo']);
  });
});
