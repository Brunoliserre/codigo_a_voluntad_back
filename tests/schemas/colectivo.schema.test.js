import { describe, expect, test } from '@jest/globals';
import {
  actualizarColectivoSchema,
  buscarColectivosQuerySchema,
  crearColectivoSchema,
  LARGO_MAXIMO_COLECTIVO,
} from '../../src/schemas/colectivo.schema.js';

const datosColectivo = (extra = {}) => ({
  nombre: 'Comedor Alegre',
  descripcion: 'Comedor infantil ubicado en el barrio de Liniers',
  tipoColectivo: 'ASOCIACION_BARRIAL',
  localidadId: '1401401002',
  ...extra,
});

// Devuelve [campo, mensaje] de cada problema, para comparar todos los errores juntos
const erroresDe = (datos) =>
  crearColectivoSchema
    .safeParse(datos)
    .error.issues.map((issue) => [issue.path.join('.'), issue.message]);

describe('crearColectivoSchema', () => {
  test('acepta un colectivo completo', () => {
    expect(crearColectivoSchema.parse(datosColectivo())).toEqual(datosColectivo());
  });

  test('acepta un colectivo sin localidad, porque el alcance puede ser nacional', () => {
    const colectivo = crearColectivoSchema.parse(datosColectivo({ localidadId: undefined }));

    expect(colectivo.localidadId).toBeUndefined();
  });

  test('recorta los espacios de los textos', () => {
    const colectivo = crearColectivoSchema.parse(datosColectivo({ nombre: '  Comedor Alegre  ' }));

    expect(colectivo.nombre).toBe('Comedor Alegre');
  });

  test('falla si falta el nombre', () => {
    expect(erroresDe(datosColectivo({ nombre: undefined }))).toEqual([
      ['nombre', 'Es obligatorio'],
    ]);
  });

  test('falla si falta el tipo de colectivo', () => {
    expect(erroresDe(datosColectivo({ tipoColectivo: undefined }))).toEqual([
      ['tipoColectivo', 'Es obligatorio'],
    ]);
  });

  test('falla si el tipo de colectivo no existe y lista los válidos', () => {
    expect(erroresDe(datosColectivo({ tipoColectivo: 'BANANA' }))).toEqual([
      ['tipoColectivo', 'Debe ser uno de: FUNDACION, ASOCIACION_BARRIAL, ONG, ASAMBLEA'],
    ]);
  });

  test('falla si el nombre no es un texto', () => {
    expect(erroresDe(datosColectivo({ nombre: 12345 }))).toEqual([['nombre', 'Debe ser un texto']]);
  });

  test('falla si la localidad no tiene formato de id de Geo', () => {
    expect(erroresDe(datosColectivo({ localidadId: 'pepito' }))).toEqual([
      ['localidadId', 'Debe ser un id de localidad válido'],
    ]);
  });

  test('falla si la localidad no es un texto', () => {
    expect(erroresDe(datosColectivo({ localidadId: 1401401002 }))).toEqual([
      ['localidadId', 'Debe ser un texto'],
    ]);
  });

  test('informa todos los errores juntos, no solo el primero', () => {
    expect(erroresDe({})).toEqual([
      ['nombre', 'Es obligatorio'],
      ['descripcion', 'Es obligatorio'],
      ['tipoColectivo', 'Es obligatorio'],
    ]);
  });

  test('rechaza campos que no están declarados en el schema', () => {
    const resultado = crearColectivoSchema.safeParse(datosColectivo({ tipoColectivos: 'ONG' }));

    expect(resultado.success).toBe(false);
    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['tipoColectivos']);
  });

  test('rechaza el campo viejo ubicacion como texto libre', () => {
    const resultado = crearColectivoSchema.safeParse(datosColectivo({ ubicacion: 'CABA' }));

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['ubicacion']);
  });
});

describe('actualizarColectivoSchema', () => {
  test('acepta un solo campo', () => {
    expect(actualizarColectivoSchema.parse({ descripcion: 'Merendero' })).toEqual({
      descripcion: 'Merendero',
    });
  });

  test('acepta todos los campos juntos', () => {
    const cambios = {
      nombre: 'Comedor Alegre',
      descripcion: 'Merendero',
      localidadId: '1401401002',
      tipoColectivo: 'ONG',
    };

    expect(actualizarColectivoSchema.parse(cambios)).toEqual(cambios);
  });

  test('acepta localidadId en null para borrar la ubicación', () => {
    expect(actualizarColectivoSchema.parse({ localidadId: null })).toEqual({ localidadId: null });
  });

  test('recorta los espacios de los textos', () => {
    expect(actualizarColectivoSchema.parse({ nombre: '  Comedor  ' }).nombre).toBe('Comedor');
  });

  test('falla con el body vacío', () => {
    const resultado = actualizarColectivoSchema.safeParse({});

    expect(resultado.error.issues[0].message).toBe('Se debe indicar al menos un campo');
  });

  test('falla con un nombre vacío, porque no se puede borrar', () => {
    expect(actualizarColectivoSchema.safeParse({ nombre: '   ' }).success).toBe(false);
  });

  test('falla con un tipo de colectivo inexistente', () => {
    const resultado = actualizarColectivoSchema.safeParse({ tipoColectivo: 'CLUB' });

    expect(resultado.error.issues[0].path).toEqual(['tipoColectivo']);
  });

  test('rechaza campos que no están declarados en el schema', () => {
    const resultado = actualizarColectivoSchema.safeParse({ ubicacion: 'CABA' });

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['ubicacion']);
  });
});

describe('buscarColectivosQuerySchema: q', () => {
  test('recorta el texto', () => {
    expect(buscarColectivosQuerySchema.parse({ q: '  comedor  ' }).q).toBe('comedor');
  });

  test.each([
    ['vacío', ''],
    ['con solo espacios', '   '],
    ['de más de 100 caracteres', 'a'.repeat(101)],
  ])('rechaza un texto %s', (_caso, q) => {
    expect(buscarColectivosQuerySchema.safeParse({ q }).success).toBe(false);
  });

  test('acepta 100 caracteres', () => {
    expect(buscarColectivosQuerySchema.safeParse({ q: 'a'.repeat(100) }).success).toBe(true);
  });

  test('sin parámetros no filtra y pide la primera página, la más reciente primero', () => {
    expect(buscarColectivosQuerySchema.parse({})).toEqual({
      pagina: 1,
      limite: 10,
      orden: 'recientes',
    });
  });

  test('convierte la página y el límite a número y acepta el orden antiguos', () => {
    expect(
      buscarColectivosQuerySchema.parse({ pagina: '2', limite: '5', orden: 'antiguos' })
    ).toEqual({ pagina: 2, limite: 5, orden: 'antiguos' });
  });

  test.each([
    ['una página en 0', { pagina: '0' }],
    ['un límite mayor a 50', { limite: '51' }],
    ['un orden inventado', { orden: 'alfabetico' }],
  ])('rechaza %s', (_caso, query) => {
    expect(buscarColectivosQuerySchema.safeParse(query).success).toBe(false);
  });

  test('rechaza un parámetro desconocido, como los otros listados', () => {
    const resultado = buscarColectivosQuerySchema.safeParse({ desconocido: '2' });

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
  });
});

describe('largos máximos del colectivo', () => {
  test.each(['nombre', 'descripcion'])('%s acepta hasta su máximo y rechaza uno más', (campo) => {
    const largo = LARGO_MAXIMO_COLECTIVO[campo];

    expect(
      crearColectivoSchema.safeParse(datosColectivo({ [campo]: 'a'.repeat(largo) })).success
    ).toBe(true);
    expect(erroresDe(datosColectivo({ [campo]: 'a'.repeat(largo + 1) }))).toEqual([
      [campo, `Debe tener como máximo ${largo} caracteres`],
    ]);
  });

  test('al editar también limita el nombre', () => {
    const resultado = actualizarColectivoSchema.safeParse({ nombre: 'a'.repeat(101) });

    expect(resultado.error.issues[0].message).toBe('Debe tener como máximo 100 caracteres');
  });
});
