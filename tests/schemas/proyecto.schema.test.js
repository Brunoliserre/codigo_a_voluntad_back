import { describe, expect, test } from '@jest/globals';
import {
  actualizarProyectoSchema,
  buscarProyectosQuerySchema,
  crearProyectoSchema,
} from '../../src/schemas/proyecto.schema.js';

const ID_A = '507f1f77-bcf8-46cd-a799-439011000000';
const ID_B = '507f191e-810c-4197-a29d-e860ea000000';

const datosPerfil = (extra = {}) => ({
  descripcion: 'Desarrollo del frontend del sitio',
  compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 6 },
  modalidades: ['GRATUITA'],
  habilidadesRequeridasIds: [ID_A],
  habilidadesOpcionalesIds: [],
  ...extra,
});

const datosProyecto = (extra = {}) => ({
  titulo: 'Sitio web institucional',
  descripcion: 'Necesitamos una web para difundir la causa',
  perfiles: [datosPerfil()],
  ...extra,
});

// Devuelve [campo, mensaje] de cada problema, para comparar todos los errores juntos
const erroresDe = (datos) =>
  crearProyectoSchema
    .safeParse(datos)
    .error.issues.map((issue) => [issue.path.join('.'), issue.message]);

describe('crearProyectoSchema', () => {
  test('acepta un proyecto con un perfil', () => {
    expect(crearProyectoSchema.parse(datosProyecto())).toEqual({
      ...datosProyecto(),
      busquedaAbierta: true,
    });
  });

  describe('convocatoria', () => {
    test('si no se indica, la búsqueda nace abierta y sin fecha de cierre', () => {
      const proyecto = crearProyectoSchema.parse(datosProyecto());

      expect(proyecto.busquedaAbierta).toBe(true);
      expect(proyecto.busquedaHasta).toBeUndefined();
    });

    test('acepta la búsqueda cerrada', () => {
      const proyecto = crearProyectoSchema.parse(datosProyecto({ busquedaAbierta: false }));

      expect(proyecto.busquedaAbierta).toBe(false);
    });

    test('convierte la fecha de cierre ISO en una fecha', () => {
      const proyecto = crearProyectoSchema.parse(
        datosProyecto({ busquedaHasta: '2026-12-31T23:59:59Z' })
      );

      expect(proyecto.busquedaHasta).toEqual(new Date('2026-12-31T23:59:59Z'));
    });

    test('falla si busquedaAbierta no es un booleano', () => {
      expect(erroresDe(datosProyecto({ busquedaAbierta: 'si' }))).toEqual([
        ['busquedaAbierta', 'Debe ser verdadero o falso'],
      ]);
    });

    test('falla si la fecha de cierre no es una fecha ISO', () => {
      expect(erroresDe(datosProyecto({ busquedaHasta: 'mañana' }))).toEqual([
        ['busquedaHasta', 'Debe ser una fecha ISO 8601, por ejemplo 2026-10-01T12:00:00Z'],
      ]);
    });
  });

  test('acepta un proyecto con varios perfiles', () => {
    const datos = datosProyecto({
      perfiles: [datosPerfil(), datosPerfil({ descripcion: 'Backend' })],
    });

    expect(crearProyectoSchema.parse(datos).perfiles).toHaveLength(2);
  });

  test('acepta los enlaces al sistema y al código fuente', () => {
    const datos = datosProyecto({
      enlaceSistema: 'https://turnos.ejemplo.org',
      enlaceCodigoFuente: 'https://github.com/ejemplo/turnos',
    });

    expect(crearProyectoSchema.parse(datos)).toEqual({ ...datos, busquedaAbierta: true });
  });

  test('los enlaces son opcionales', () => {
    expect(crearProyectoSchema.parse(datosProyecto()).enlaceSistema).toBeUndefined();
  });

  test('falla si un enlace no es una URL', () => {
    expect(erroresDe(datosProyecto({ enlaceSistema: 'no-es-una-url' }))).toEqual([
      ['enlaceSistema', 'Debe ser una URL válida'],
    ]);
  });

  test('recorta los espacios de los textos', () => {
    expect(crearProyectoSchema.parse(datosProyecto({ titulo: '  Sitio web  ' })).titulo).toBe(
      'Sitio web'
    );
  });

  test('falla si falta el título', () => {
    expect(erroresDe(datosProyecto({ titulo: undefined }))).toEqual([['titulo', 'Es obligatorio']]);
  });

  test('falla si el proyecto no tiene ningún perfil', () => {
    expect(erroresDe(datosProyecto({ perfiles: [] }))).toEqual([
      ['perfiles', 'Debe indicar al menos uno'],
    ]);
  });

  test('falla si perfiles no es una lista', () => {
    expect(erroresDe(datosProyecto({ perfiles: 'uno' }))).toEqual([
      ['perfiles', 'Debe ser una lista'],
    ]);
  });

  test('informa la posición del perfil que tiene el error', () => {
    const datos = datosProyecto({
      perfiles: [
        datosPerfil(),
        datosPerfil({ compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 0 } }),
      ],
    });

    expect(erroresDe(datos)).toEqual([['perfiles.1.compromiso.cantidad', 'Debe ser mayor a 0']]);
  });

  test('rechaza que el cliente envíe el colectivo, porque el dueño es el de la sesión', () => {
    const resultado = crearProyectoSchema.safeParse(datosProyecto({ colectivoId: ID_B }));

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['colectivoId']);
  });

  test('informa todos los errores juntos, no solo el primero', () => {
    expect(erroresDe({})).toEqual([
      ['titulo', 'Es obligatorio'],
      ['descripcion', 'Es obligatorio'],
      ['perfiles', 'Debe ser una lista'],
    ]);
  });

  test('rechaza que el cliente envíe el estado, porque un proyecto nuevo siempre nace activo', () => {
    const resultado = crearProyectoSchema.safeParse(datosProyecto({ estado: 'FINALIZADO' }));

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['estado']);
  });
});

describe('actualizarProyectoSchema', () => {
  test.each([
    { titulo: 'Sitio web del comedor' },
    { descripcion: 'Otra descripción' },
    { enlaceSistema: 'https://comedor.org' },
    { enlaceSistema: null },
    { enlaceCodigoFuente: null },
    { estado: 'FINALIZADO' },
    { titulo: 'Último cambio', estado: 'FINALIZADO' },
  ])('acepta %j', (cambios) => {
    expect(actualizarProyectoSchema.parse(cambios)).toEqual(cambios);
  });

  test('recorta los espacios de los textos', () => {
    expect(actualizarProyectoSchema.parse({ titulo: '  Huerta  ' }).titulo).toBe('Huerta');
  });

  test('rechaza un body vacío', () => {
    const resultado = actualizarProyectoSchema.safeParse({});

    expect(resultado.error.issues[0].message).toBe('Se debe indicar al menos un campo');
  });

  test.each([
    { estado: 'ACTIVO' },
    { titulo: '   ' },
    { titulo: null },
    { descripcion: 7 },
    { enlaceSistema: 'no-es-una-url' },
    { enlaceCodigoFuente: 3 },
  ])('rechaza el valor inválido %j', (cambios) => {
    expect(actualizarProyectoSchema.safeParse(cambios).success).toBe(false);
  });

  test.each([{ colectivoId: 'otro' }, { perfiles: [] }])(
    'rechaza el campo %j, que este endpoint no modifica',
    (cambios) => {
      const resultado = actualizarProyectoSchema.safeParse({ titulo: 'Huerta', ...cambios });

      expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    }
  );
});

describe('actualizarProyectoSchema: convocatoria', () => {
  test.each([{ busquedaAbierta: true }, { busquedaAbierta: false }, { busquedaHasta: null }])(
    'acepta %j',
    (cambios) => {
      expect(actualizarProyectoSchema.parse(cambios)).toEqual(cambios);
    }
  );

  test('convierte busquedaHasta en fecha', () => {
    const { busquedaHasta } = actualizarProyectoSchema.parse({
      busquedaHasta: '2026-12-31T23:59:59Z',
    });

    expect(busquedaHasta).toEqual(new Date('2026-12-31T23:59:59Z'));
  });

  test('una fecha pasada pasa el schema: la rechaza el service según lo guardado', () => {
    expect(
      actualizarProyectoSchema.safeParse({ busquedaHasta: '2020-01-01T00:00:00Z' }).success
    ).toBe(true);
  });

  test.each([
    { busquedaAbierta: 'si' },
    { busquedaHasta: '31/12/2026' },
    { busquedaHasta: '2026-12-31' },
    { busquedaHasta: 0 },
  ])('rechaza el valor inválido %j', (cambios) => {
    expect(actualizarProyectoSchema.safeParse(cambios).success).toBe(false);
  });
});

describe('buscarProyectosQuerySchema: aceptaPostulaciones', () => {
  test.each([
    ['true', true],
    ['false', false],
  ])('convierte %s en %s', (texto, valor) => {
    expect(buscarProyectosQuerySchema.parse({ aceptaPostulaciones: texto })).toMatchObject({
      aceptaPostulaciones: valor,
    });
  });

  test('sin el parámetro no filtra', () => {
    expect(buscarProyectosQuerySchema.parse({}).aceptaPostulaciones).toBeUndefined();
  });

  test.each(['si', 'TRUE', '1'])('rechaza %s', (texto) => {
    const resultado = buscarProyectosQuerySchema.safeParse({ aceptaPostulaciones: texto });

    expect(resultado.error.issues[0].message).toBe('Debe ser true o false');
  });
});

describe('buscarProyectosQuerySchema: q', () => {
  test('recorta el texto', () => {
    expect(buscarProyectosQuerySchema.parse({ q: '  comedor  ' }).q).toBe('comedor');
  });

  test.each([
    ['vacío', ''],
    ['con solo espacios', '   '],
    ['de más de 100 caracteres', 'a'.repeat(101)],
  ])('rechaza un texto %s', (_caso, q) => {
    expect(buscarProyectosQuerySchema.safeParse({ q }).success).toBe(false);
  });

  test('acepta 100 caracteres', () => {
    expect(buscarProyectosQuerySchema.safeParse({ q: 'a'.repeat(100) }).success).toBe(true);
  });
});

describe('buscarProyectosQuerySchema: provincia', () => {
  test('acepta el id de una provincia', () => {
    expect(buscarProyectosQuerySchema.parse({ provincia: '14' }).provincia).toBe('14');
  });

  test('es opcional', () => {
    expect(buscarProyectosQuerySchema.parse({}).provincia).toBeUndefined();
  });

  test.each(['cordoba', '', '1 4', '-1', '14.5'])('rechaza %p', (provincia) => {
    const resultado = buscarProyectosQuerySchema.safeParse({ provincia });

    expect(resultado.success).toBe(false);
    expect(resultado.error.issues[0].message).toBe('Debe ser un id de provincia válido');
  });
});

describe('buscarProyectosQuerySchema: orden', () => {
  test('por defecto es recientes', () => {
    expect(buscarProyectosQuerySchema.parse({}).orden).toBe('recientes');
  });

  test.each(['recientes', 'antiguos', 'titulo', 'avance', 'cierre'])('acepta %s', (orden) => {
    expect(buscarProyectosQuerySchema.parse({ orden }).orden).toBe(orden);
  });

  test.each(['alfabetico', '', 'TITULO'])('rechaza %p', (orden) => {
    const resultado = buscarProyectosQuerySchema.safeParse({ orden });

    expect(resultado.success).toBe(false);
    expect(resultado.error.issues[0].message).toBe(
      'Debe ser uno de: recientes, antiguos, titulo, avance, cierre'
    );
  });
});
