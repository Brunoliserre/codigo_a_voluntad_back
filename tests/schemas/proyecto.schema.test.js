import { describe, expect, test } from '@jest/globals';
import { crearProyectoSchema } from '../../src/schemas/proyecto.schema.js';

const datosProyecto = (extra = {}) => ({
  titulo: 'Sitio web institucional',
  descripcion: 'Necesitamos una web para difundir la causa',
  compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 6 },
  modalidades: ['GRATUITA'],
  habilidadIds: [1, 2],
  colectivoId: 1,
  ...extra,
});

// Devuelve [campo, mensaje] de cada problema, para comparar todos los errores juntos
const erroresDe = (datos) =>
  crearProyectoSchema
    .safeParse(datos)
    .error.issues.map((issue) => [issue.path.join('.'), issue.message]);

describe('crearProyectoSchema', () => {
  test('acepta un proyecto completo', () => {
    expect(crearProyectoSchema.parse(datosProyecto())).toEqual(datosProyecto());
  });

  test('si se omiten, modalidades y habilidadIds quedan como listas vacías', () => {
    const { modalidades, habilidadIds, ...sinListas } = datosProyecto();

    const proyecto = crearProyectoSchema.parse(sinListas);

    expect(modalidades).toEqual(['GRATUITA']);
    expect(habilidadIds).toEqual([1, 2]);
    expect(proyecto.modalidades).toEqual([]);
    expect(proyecto.habilidadIds).toEqual([]);
  });

  test('acepta una cantidad de horas con decimales', () => {
    const proyecto = crearProyectoSchema.parse(
      datosProyecto({ compromiso: { unidad: 'HORAS_TOTALES', cantidad: 2.5 } })
    );

    expect(proyecto.compromiso.cantidad).toBe(2.5);
  });

  test('recorta los espacios de los textos', () => {
    const proyecto = crearProyectoSchema.parse(datosProyecto({ titulo: '  Sitio web  ' }));

    expect(proyecto.titulo).toBe('Sitio web');
  });

  test('falla si falta el título', () => {
    expect(erroresDe(datosProyecto({ titulo: undefined }))).toEqual([['titulo', 'Es obligatorio']]);
  });

  test('falla si falta el compromiso', () => {
    expect(erroresDe(datosProyecto({ compromiso: undefined }))).toEqual([
      ['compromiso', 'Es obligatorio'],
    ]);
  });

  test('falla si el compromiso no es un objeto', () => {
    expect(erroresDe(datosProyecto({ compromiso: 5 }))).toEqual([
      ['compromiso', 'Debe ser un objeto'],
    ]);
  });

  test('falla si la unidad del compromiso no existe y lista las válidas', () => {
    expect(erroresDe(datosProyecto({ compromiso: { unidad: 'DIAS', cantidad: 6 } }))).toEqual([
      ['compromiso.unidad', 'Debe ser uno de: HORAS_TOTALES, HORAS_SEMANALES, HORAS_MENSUALES'],
    ]);
  });

  test.each([
    ['falta', undefined, 'Es obligatorio'],
    ['no es un número', '6', 'Debe ser un número'],
    ['es cero', 0, 'Debe ser mayor a 0'],
    ['es negativa', -3, 'Debe ser mayor a 0'],
  ])('falla si la cantidad del compromiso %s', (_caso, cantidad, mensaje) => {
    expect(
      erroresDe(datosProyecto({ compromiso: { unidad: 'HORAS_SEMANALES', cantidad } }))
    ).toEqual([['compromiso.cantidad', mensaje]]);
  });

  test('rechaza campos no declarados dentro del compromiso', () => {
    const resultado = crearProyectoSchema.safeParse(
      datosProyecto({ compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 6, extra: true } })
    );

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].path).toEqual(['compromiso']);
    expect(resultado.error.issues[0].keys).toEqual(['extra']);
  });

  test('falla si una modalidad no existe', () => {
    expect(erroresDe(datosProyecto({ modalidades: ['GRATUITA', 'REGALADA'] }))).toEqual([
      ['modalidades.1', 'Debe ser uno de: GRATUITA, CON_INCENTIVO, CONTRATACION_EVENTUAL'],
    ]);
  });

  test('falla si falta el colectivo', () => {
    expect(erroresDe(datosProyecto({ colectivoId: undefined }))).toEqual([
      ['colectivoId', 'Es obligatorio'],
    ]);
  });

  test('falla si el colectivo no es un id válido', () => {
    expect(erroresDe(datosProyecto({ colectivoId: 0 }))).toEqual([
      ['colectivoId', 'Debe ser mayor a 0'],
    ]);
  });

  test('falla si habilidadIds tiene ids repetidos', () => {
    expect(erroresDe(datosProyecto({ habilidadIds: [1, 1] }))).toEqual([
      ['habilidadIds', 'No puede tener ids repetidos'],
    ]);
  });

  test('informa todos los errores juntos, no solo el primero', () => {
    expect(erroresDe({})).toEqual([
      ['titulo', 'Es obligatorio'],
      ['descripcion', 'Es obligatorio'],
      ['compromiso', 'Es obligatorio'],
      ['colectivoId', 'Es obligatorio'],
    ]);
  });

  test('rechaza que el cliente envíe el estado, porque un proyecto nuevo siempre nace activo', () => {
    const resultado = crearProyectoSchema.safeParse(datosProyecto({ estado: 'FINALIZADO' }));

    expect(resultado.error.issues[0].code).toBe('unrecognized_keys');
    expect(resultado.error.issues[0].keys).toEqual(['estado']);
  });
});
