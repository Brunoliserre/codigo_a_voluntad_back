import { describe, expect, test } from '@jest/globals';
import { crearPerfilSchema, actualizarPerfilSchema } from '../../src/schemas/perfil.schema.js';

const ID_A = '507f1f77-bcf8-46cd-a799-439011000000';
const ID_B = '507f191e-810c-4197-a29d-e860ea000000';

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
    expect(crearPerfilSchema.parse(datosPerfil())).toEqual({
      ...datosPerfil(),
      busquedaAbierta: true,
    });
  });

  describe('búsqueda', () => {
    test('si no se indica, nace abierta y sin fecha de cierre', () => {
      const perfil = crearPerfilSchema.parse(datosPerfil());

      expect(perfil.busquedaAbierta).toBe(true);
      expect(perfil.busquedaHasta).toBeUndefined();
    });

    test('acepta la búsqueda cerrada', () => {
      expect(crearPerfilSchema.parse(datosPerfil({ busquedaAbierta: false })).busquedaAbierta).toBe(
        false
      );
    });

    test('convierte la fecha de cierre ISO en una fecha', () => {
      const perfil = crearPerfilSchema.parse(
        datosPerfil({ busquedaHasta: '2026-12-31T23:59:59Z' })
      );

      expect(perfil.busquedaHasta).toEqual(new Date('2026-12-31T23:59:59Z'));
    });

    test('falla si busquedaAbierta no es un booleano', () => {
      expect(erroresDe(datosPerfil({ busquedaAbierta: 'si' }))).toEqual([
        ['busquedaAbierta', 'Debe ser verdadero o falso'],
      ]);
    });

    test('falla si la fecha de cierre no es una fecha ISO', () => {
      expect(erroresDe(datosPerfil({ busquedaHasta: 'mañana' }))).toEqual([
        ['busquedaHasta', 'Debe ser una fecha ISO 8601, por ejemplo 2026-10-01T12:00:00Z'],
      ]);
    });
  });

  describe('cupo', () => {
    test('es opcional: sin cupo el perfil no tiene límite', () => {
      expect(crearPerfilSchema.parse(datosPerfil()).cupo).toBeUndefined();
    });

    test('acepta un cupo entero de 1 o más', () => {
      expect(crearPerfilSchema.parse(datosPerfil({ cupo: 3 })).cupo).toBe(3);
    });

    test.each([
      [0, 'Debe ser 1 o más'],
      [-1, 'Debe ser 1 o más'],
      [1.5, 'Debe ser un número entero'],
      ['3', 'Debe ser un número'],
      [null, 'Debe ser un número'],
    ])('falla con cupo %p', (cupo, mensaje) => {
      expect(erroresDe(datosPerfil({ cupo }))).toEqual([['cupo', mensaje]]);
    });

    test('al actualizar, null quita el límite', () => {
      expect(actualizarPerfilSchema.parse({ cupo: null })).toEqual({ cupo: null });
    });

    test('al actualizar, acepta un cupo nuevo', () => {
      expect(actualizarPerfilSchema.parse({ cupo: 5 })).toEqual({ cupo: 5 });
    });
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

describe('actualizarPerfilSchema', () => {
  const erroresDeCambios = (datos) =>
    actualizarPerfilSchema
      .safeParse(datos)
      .error.issues.map((issue) => [issue.path.join('.'), issue.message]);

  test('acepta un solo campo', () => {
    expect(actualizarPerfilSchema.parse({ descripcion: 'Tester' })).toEqual({
      descripcion: 'Tester',
    });
  });

  test('acepta todos los campos', () => {
    expect(actualizarPerfilSchema.parse(datosPerfil())).toEqual(datosPerfil());
  });

  test('no completa las habilidades opcionales si no se envían, para no borrarlas', () => {
    const cambios = actualizarPerfilSchema.parse({ descripcion: 'Tester' });

    expect(cambios).not.toHaveProperty('habilidadesOpcionalesIds');
  });

  test('acepta una lista vacía de opcionales para quitarlas todas', () => {
    expect(actualizarPerfilSchema.parse({ habilidadesOpcionalesIds: [] })).toEqual({
      habilidadesOpcionalesIds: [],
    });
  });

  test('falla si no se envía ningún campo', () => {
    expect(erroresDeCambios({})).toEqual([['', 'Se debe indicar al menos un campo']]);
  });

  test('rechaza campos no declarados', () => {
    expect(actualizarPerfilSchema.safeParse({ titulo: 'Otro' }).error.issues[0].code).toBe(
      'unrecognized_keys'
    );
  });

  test('si se envían, valen las mismas reglas que al crear', () => {
    expect(
      erroresDeCambios({
        descripcion: '   ',
        compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 0 },
        modalidades: [],
        habilidadesRequeridasIds: [],
      })
    ).toEqual([
      ['descripcion', 'No puede estar vacío'],
      ['compromiso.cantidad', 'Debe ser mayor a 0'],
      ['modalidades', 'Debe indicar al menos una'],
      ['habilidadesRequeridasIds', 'Debe indicar al menos una'],
    ]);
  });

  test('el compromiso se reemplaza entero: no acepta solo una parte', () => {
    expect(erroresDeCambios({ compromiso: { cantidad: 5 } })).toEqual([
      ['compromiso.unidad', 'Es obligatorio'],
    ]);
  });
});

describe('actualizarPerfilSchema: búsqueda', () => {
  test.each([{ busquedaAbierta: true }, { busquedaAbierta: false }, { busquedaHasta: null }])(
    'acepta %j',
    (cambios) => {
      expect(actualizarPerfilSchema.parse(cambios)).toEqual(cambios);
    }
  );

  test('convierte busquedaHasta en fecha', () => {
    const { busquedaHasta } = actualizarPerfilSchema.parse({
      busquedaHasta: '2026-12-31T23:59:59Z',
    });

    expect(busquedaHasta).toEqual(new Date('2026-12-31T23:59:59Z'));
  });

  test('una fecha pasada pasa el schema: la rechaza el service según lo guardado', () => {
    expect(
      actualizarPerfilSchema.safeParse({ busquedaHasta: '2020-01-01T00:00:00Z' }).success
    ).toBe(true);
  });

  test.each([
    { busquedaAbierta: 'si' },
    { busquedaHasta: '31/12/2026' },
    { busquedaHasta: '2026-12-31' },
    { busquedaHasta: 0 },
  ])('rechaza el valor inválido %j', (cambios) => {
    expect(actualizarPerfilSchema.safeParse(cambios).success).toBe(false);
  });
});
