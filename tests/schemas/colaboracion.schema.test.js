import { describe, expect, test } from '@jest/globals';
import {
  crearColaboracionSchema,
  postularseSchema,
  resolverPostulacionSchema,
  resolverPostulacionPropiaSchema,
} from '../../src/schemas/colaboracion.schema.js';

const ID_A = '507f1f77-bcf8-46cd-a799-439011000000';
const ID_B = '507f191e-810c-4197-a29d-e860ea000000';
const ID_C = '65f0a1b2-c3d4-4e5f-a607-182930000000';

const datosColaboracion = (extra = {}) => ({
  proyectoId: ID_A,
  perfilId: ID_B,
  colaboradoraId: ID_C,
  ...extra,
});

// Devuelve [campo, mensaje] de cada problema, para comparar todos los errores juntos
const erroresDe = (datos) =>
  crearColaboracionSchema
    .safeParse(datos)
    .error.issues.map((issue) => [issue.path.join('.'), issue.message]);

describe('crearColaboracionSchema', () => {
  test('acepta un proyecto, un perfil y una colaboradora', () => {
    expect(crearColaboracionSchema.parse(datosColaboracion())).toEqual({
      ...datosColaboracion(),
      anonima: false,
    });
  });

  test('la colaboración no es anónima si no se indica lo contrario', () => {
    expect(crearColaboracionSchema.parse(datosColaboracion()).anonima).toBe(false);
  });

  test('acepta que la colaboración sea anónima', () => {
    expect(crearColaboracionSchema.parse(datosColaboracion({ anonima: true })).anonima).toBe(true);
  });

  test('falla si anonima no es un booleano', () => {
    expect(erroresDe(datosColaboracion({ anonima: 'si' }))).toEqual([
      ['anonima', 'Debe ser verdadero o falso'],
    ]);
  });

  test.each([
    ['el proyecto', 'proyectoId'],
    ['el perfil', 'perfilId'],
    ['la colaboradora', 'colaboradoraId'],
  ])('falla si falta %s', (_caso, campo) => {
    expect(erroresDe(datosColaboracion({ [campo]: undefined }))).toEqual([
      [campo, 'Es obligatorio'],
    ]);
  });

  test('falla si un id no es un texto', () => {
    expect(erroresDe(datosColaboracion({ colaboradoraId: 0 }))).toEqual([
      ['colaboradoraId', 'Debe ser un texto'],
    ]);
  });

  test('falla si un id no tiene formato de UUID', () => {
    expect(erroresDe(datosColaboracion({ proyectoId: '1' }))).toEqual([
      ['proyectoId', 'Debe ser un id válido'],
    ]);
  });

  test('informa todos los errores juntos, no solo el primero', () => {
    expect(erroresDe({})).toEqual([
      ['proyectoId', 'Es obligatorio'],
      ['perfilId', 'Es obligatorio'],
      ['colaboradoraId', 'Es obligatorio'],
    ]);
  });

  test.each([
    ['la fecha de inicio', { fechaInicio: '2026-01-01' }],
    ['su propio id', { id: 99 }],
  ])('rechaza que el cliente envíe %s, porque lo genera el sistema', (_caso, extra) => {
    const resultado = crearColaboracionSchema.safeParse(datosColaboracion(extra));

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(Object.keys(extra));
  });
});

describe('postularseSchema', () => {
  test('acepta un perfil y por defecto no es anónima', () => {
    expect(postularseSchema.parse({ perfilId: ID_B })).toEqual({ perfilId: ID_B, anonima: false });
  });

  test('rechaza un perfil que no es un id, y campos desconocidos', () => {
    expect(postularseSchema.safeParse({ perfilId: 'x' }).success).toBe(false);
    expect(postularseSchema.safeParse({ perfilId: ID_B, colaboradoraId: ID_C }).success).toBe(
      false
    );
  });
});

describe('resolverPostulacionSchema (colectivo)', () => {
  test.each(['ACEPTADA', 'RECHAZADA', 'FINALIZADA'])('acepta pasar a %s', (estado) => {
    expect(resolverPostulacionSchema.parse({ estado }).estado).toBe(estado);
  });

  test.each(['CANCELADA', 'PENDIENTE', 'otra'])('rechaza pasar a %s', (estado) => {
    expect(resolverPostulacionSchema.safeParse({ estado }).success).toBe(false);
  });

  test('el motivo solo se admite con FINALIZADA', () => {
    expect(resolverPostulacionSchema.parse({ estado: 'FINALIZADA', motivo: 'Se fue' }).motivo).toBe(
      'Se fue'
    );
    const resultado = resolverPostulacionSchema.safeParse({ estado: 'RECHAZADA', motivo: 'x' });
    expect(resultado.error.issues.map((i) => i.path.join('.'))).toEqual(['motivo']);
  });

  test('el estado es obligatorio', () => {
    expect(resolverPostulacionSchema.safeParse({}).success).toBe(false);
  });
});

describe('resolverPostulacionPropiaSchema (colaboradora)', () => {
  test.each(['CANCELADA', 'FINALIZADA'])('acepta pasar a %s', (estado) => {
    expect(resolverPostulacionPropiaSchema.parse({ estado }).estado).toBe(estado);
  });

  test.each(['ACEPTADA', 'RECHAZADA'])('rechaza pasar a %s', (estado) => {
    expect(resolverPostulacionPropiaSchema.safeParse({ estado }).success).toBe(false);
  });
});
