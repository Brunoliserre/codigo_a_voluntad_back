import { describe, expect, test } from '@jest/globals';
import { crearProyectoSchema } from '../../src/schemas/proyecto.schema.js';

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
  colectivoId: ID_B,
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
    expect(crearProyectoSchema.parse(datosProyecto())).toEqual(datosProyecto());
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

    expect(crearProyectoSchema.parse(datos)).toEqual(datos);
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

  test('falla si falta el colectivo', () => {
    expect(erroresDe(datosProyecto({ colectivoId: undefined }))).toEqual([
      ['colectivoId', 'Es obligatorio'],
    ]);
  });

  test('falla si el colectivo no es un id válido', () => {
    expect(erroresDe(datosProyecto({ colectivoId: '1' }))).toEqual([
      ['colectivoId', 'Debe ser un id válido'],
    ]);
  });

  test('informa todos los errores juntos, no solo el primero', () => {
    expect(erroresDe({})).toEqual([
      ['titulo', 'Es obligatorio'],
      ['descripcion', 'Es obligatorio'],
      ['perfiles', 'Debe ser una lista'],
      ['colectivoId', 'Es obligatorio'],
    ]);
  });

  test('rechaza que el cliente envíe el estado, porque un proyecto nuevo siempre nace activo', () => {
    const resultado = crearProyectoSchema.safeParse(datosProyecto({ estado: 'FINALIZADO' }));

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['estado']);
  });
});
