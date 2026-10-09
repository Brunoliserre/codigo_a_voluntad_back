import { describe, expect, test } from '@jest/globals';
import { crearPerfilSchema } from '../../src/schemas/perfil.schema.js';

const ID_A = '507f1f77bcf86cd799439011';
const ID_B = '507f191e810c19729de860ea';

const datosPerfil = (extra = {}) => ({
  descripcion: 'Desarrollo del frontend del sitio',
  compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 6 },
  modalidades: ['GRATUITA'],
  habilidadesRequeridasIds: [ID_A],
  habilidadesOpcionalesIds: [ID_B],
  ...extra,
});

// Devuelve [campo, mensaje] de cada problema, para comparar todos los errores juntos
const erroresDe = (datos) =>
  crearPerfilSchema
    .safeParse(datos)
    .error.issues.map((issue) => [issue.path.join('.'), issue.message]);

describe('crearPerfilSchema', () => {
  test('acepta un perfil completo', () => {
    expect(crearPerfilSchema.parse(datosPerfil())).toEqual(datosPerfil());
  });

  test('si se omiten, las habilidades opcionales quedan como lista vacía', () => {
    const perfil = crearPerfilSchema.parse(datosPerfil({ habilidadesOpcionalesIds: undefined }));

    expect(perfil.habilidadesOpcionalesIds).toEqual([]);
  });

  test('acepta una cantidad de horas con decimales', () => {
    const perfil = crearPerfilSchema.parse(
      datosPerfil({ compromiso: { unidad: 'HORAS_TOTALES', cantidad: 2.5 } })
    );

    expect(perfil.compromiso.cantidad).toBe(2.5);
  });

  test('recorta los espacios de los textos', () => {
    expect(crearPerfilSchema.parse(datosPerfil({ descripcion: '  Frontend  ' })).descripcion).toBe(
      'Frontend'
    );
  });

  test('falla si el perfil no pide ninguna habilidad requerida', () => {
    expect(erroresDe(datosPerfil({ habilidadesRequeridasIds: [] }))).toEqual([
      ['habilidadesRequeridasIds', 'Debe indicar al menos una'],
    ]);
  });

  test('falla si el perfil no ofrece ninguna modalidad', () => {
    expect(erroresDe(datosPerfil({ modalidades: [] }))).toEqual([
      ['modalidades', 'Debe indicar al menos una'],
    ]);
  });

  test('falla si falta el compromiso', () => {
    expect(erroresDe(datosPerfil({ compromiso: undefined }))).toEqual([
      ['compromiso', 'Es obligatorio'],
    ]);
  });

  test('falla si el compromiso no es un objeto', () => {
    expect(erroresDe(datosPerfil({ compromiso: 5 }))).toEqual([
      ['compromiso', 'Debe ser un objeto'],
    ]);
  });

  test('falla si la unidad del compromiso no existe y lista las válidas', () => {
    expect(erroresDe(datosPerfil({ compromiso: { unidad: 'DIAS', cantidad: 6 } }))).toEqual([
      ['compromiso.unidad', 'Debe ser uno de: HORAS_TOTALES, HORAS_SEMANALES, HORAS_MENSUALES'],
    ]);
  });

  test.each([
    ['falta', undefined, 'Es obligatorio'],
    ['no es un número', '6', 'Debe ser un número'],
    ['es cero', 0, 'Debe ser mayor a 0'],
    ['es negativa', -3, 'Debe ser mayor a 0'],
  ])('falla si la cantidad del compromiso %s', (_caso, cantidad, mensaje) => {
    expect(erroresDe(datosPerfil({ compromiso: { unidad: 'HORAS_SEMANALES', cantidad } }))).toEqual(
      [['compromiso.cantidad', mensaje]]
    );
  });

  test('rechaza campos no declarados dentro del compromiso', () => {
    const resultado = crearPerfilSchema.safeParse(
      datosPerfil({ compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 6, extra: true } })
    );

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].path).toEqual(['compromiso']);
    expect(resultado.error.issues[0].keys).toEqual(['extra']);
  });

  test('falla si una modalidad no existe', () => {
    expect(erroresDe(datosPerfil({ modalidades: ['GRATUITA', 'REGALADA'] }))).toEqual([
      ['modalidades.1', 'Debe ser uno de: GRATUITA, CON_INCENTIVO, CONTRATACION_EVENTUAL'],
    ]);
  });

  test('falla si las habilidades requeridas tienen ids repetidos', () => {
    expect(erroresDe(datosPerfil({ habilidadesRequeridasIds: [ID_A, ID_A] }))).toEqual([
      ['habilidadesRequeridasIds', 'No puede tener ids repetidos'],
    ]);
  });
});
