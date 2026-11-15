import { describe, expect, test } from '@jest/globals';
import {
  postularseSchema,
  resolverPostulacionSchema,
  resolverPostulacionPropiaSchema,
} from '../../src/schemas/colaboracion.schema.js';

const ID_B = '507f191e-810c-4197-a29d-e860ea000000';
const ID_C = '65f0a1b2-c3d4-4e5f-a607-182930000000';

// Devuelve [campo, mensaje] de cada problema, para comparar todos los errores juntos
const erroresDe = (datos) =>
  postularseSchema
    .safeParse(datos)
    .error.issues.map((issue) => [issue.path.join('.'), issue.message]);

describe('postularseSchema', () => {
  test('acepta un perfil y por defecto no es anónima', () => {
    expect(postularseSchema.parse({ perfilId: ID_B })).toEqual({ perfilId: ID_B, anonima: false });
  });

  test('acepta que la postulación sea anónima', () => {
    expect(postularseSchema.parse({ perfilId: ID_B, anonima: true }).anonima).toBe(true);
  });

  test('falla si anonima no es un booleano', () => {
    expect(erroresDe({ perfilId: ID_B, anonima: 'si' })).toEqual([
      ['anonima', 'Debe ser verdadero o falso'],
    ]);
  });

  test('falla si falta el perfil', () => {
    expect(erroresDe({})).toEqual([['perfilId', 'Es obligatorio']]);
  });

  test('falla si el perfil no tiene formato de UUID', () => {
    expect(erroresDe({ perfilId: '1' })).toEqual([['perfilId', 'Debe ser un id válido']]);
  });

  test.each([
    ['el proyecto, que sale de la URL', { proyectoId: ID_C }],
    ['la colaboradora, que sale de la sesión', { colaboradoraId: ID_C }],
    ['la fecha de inicio, que genera el sistema', { fechaInicio: '2026-01-01' }],
  ])('rechaza que el cliente envíe %s', (_caso, extra) => {
    const resultado = postularseSchema.safeParse({ perfilId: ID_B, ...extra });

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(Object.keys(extra));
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
