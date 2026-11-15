import { jest, beforeEach, describe, expect, test } from '@jest/globals';

jest.unstable_mockModule('../../src/repositories/proyecto.repository.js', () => ({
  findAll: jest.fn(),
  count: jest.fn(),
  findById: jest.fn(),
  save: jest.fn(),
}));

jest.unstable_mockModule('../../src/repositories/colaboracion.repository.js', () => ({
  existsByPerfil: jest.fn(),
  contarAceptadasPorPerfil: jest.fn(),
  findByProyectoId: jest.fn(),
  guardarTransiciones: jest.fn(),
  findParticipacionesDeProyectos: jest.fn(),
}));

jest.unstable_mockModule('../../src/services/colectivo.service.js', () => ({
  obtenerColectivo: jest.fn(),
  obtenerColectivosConUbicacionPorIds: jest.fn(),
  obtenerIdsDeColectivosDeProvincia: jest.fn(),
}));

jest.unstable_mockModule('../../src/services/habilidad.service.js', () => ({
  obtenerPorIds: jest.fn(),
  obtenerPorCodigos: jest.fn(),
}));

const proyectosRepo = await import('../../src/repositories/proyecto.repository.js');
const colaboracionesRepo = await import('../../src/repositories/colaboracion.repository.js');
const colectivoService = await import('../../src/services/colectivo.service.js');
const habilidadService = await import('../../src/services/habilidad.service.js');
const proyectoService = await import('../../src/services/proyecto.service.js');

const { Proyecto } = await import('../../src/domain/proyecto/proyecto.js');
const { Perfil } = await import('../../src/domain/perfil/perfil.js');
const { Logro } = await import('../../src/domain/proyecto/logro.js');
const { Compromiso } = await import('../../src/domain/compromiso/compromiso.js');
const { Habilidad } = await import('../../src/domain/habilidad/habilidad.js');
const { Estado } = await import('../../src/domain/proyecto/estado.js');

const { NotFoundError } = await import('../../src/errors/NotFoundError.js');
const { DatosInvalidosError } = await import('../../src/errors/DatosInvalidosError.js');
const { ProyectoFinalizadoError } = await import('../../src/errors/ProyectoFinalizadoError.js');
const { PerfilConColaboracionesError } =
  await import('../../src/errors/PerfilConColaboracionesError.js');

const { CupoMenorQueAceptadasError } =
  await import('../../src/errors/CupoMenorQueAceptadasError.js');
const { ColaboracionModificadaError } =
  await import('../../src/errors/ColaboracionModificadaError.js');
const { ProyectoModificadoError } = await import('../../src/errors/ProyectoModificadoError.js');
const { Colaboracion } = await import('../../src/domain/colaboracion/colaboracion.js');
const { EstadoColaboracion, OrigenBaja } =
  await import('../../src/domain/colaboracion/estado-colaboracion.js');

const PROYECTO_ID = '507f1f77-bcf8-46cd-a799-439011000000';
const PERFIL_ID = '507f191e-810c-4197-a29d-e860ea000000';
const LOGRO_ID = '65f0a1b2-c3d4-4e5f-a607-182930000000';
const OTRO_ID = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';

const react = new Habilidad({ id: 'h1', titulo: 'React', codigo: 'desarrollo_web_react' });
const node = new Habilidad({ id: 'h2', titulo: 'Node', codigo: 'desarrollo_node' });
const python = new Habilidad({ id: 'h3', titulo: 'Python', codigo: 'desarrollo_python' });

const crearPerfil = () =>
  new Perfil({
    id: PERFIL_ID,
    descripcion: 'Frontend',
    compromiso: new Compromiso({ unidad: 'HORAS_SEMANALES', cantidad: 10 }),
    modalidades: ['GRATUITA'],
    habilidadesRequeridas: [react],
    habilidadesOpcionales: [node],
  });

const crearLogro = () =>
  new Logro({
    id: LOGRO_ID,
    descripcion: 'Primer prototipo',
    porcentajeConcrecion: 30,
    fecha: new Date('2026-09-14T12:00:00.000Z'),
  });

const crearProyecto = ({ estado = Estado.ACTIVO } = {}) =>
  new Proyecto({
    id: PROYECTO_ID,
    titulo: 'Sistema de turnos',
    descripcion: 'Para el centro de salud',
    estado,
    perfiles: [crearPerfil()],
    logros: [crearLogro()],
  });

let proyecto;

beforeEach(() => {
  jest.clearAllMocks();
  proyecto = crearProyecto();
  proyectosRepo.findById.mockResolvedValue(proyecto);
  proyectosRepo.save.mockImplementation(async (p) => p);
  colectivoService.obtenerColectivosConUbicacionPorIds.mockResolvedValue([]);
  colaboracionesRepo.existsByPerfil.mockResolvedValue(false);
  colaboracionesRepo.contarAceptadasPorPerfil.mockResolvedValue(0);
});

describe('actualizarPerfil', () => {
  describe('cupo', () => {
    test('no permite bajar el cupo por debajo de las aceptadas y no guarda nada', async () => {
      colaboracionesRepo.contarAceptadasPorPerfil.mockResolvedValue(3);

      await expect(
        proyectoService.actualizarPerfil(PROYECTO_ID, PERFIL_ID, { cupo: 2, descripcion: 'Otra' })
      ).rejects.toThrow(CupoMenorQueAceptadasError);

      expect(proyectosRepo.save).not.toHaveBeenCalled();
      expect(proyecto.perfiles[0].descripcion).toBe('Frontend');
    });

    test('permite un cupo igual a las aceptadas', async () => {
      colaboracionesRepo.contarAceptadasPorPerfil.mockResolvedValue(3);

      const perfil = await proyectoService.actualizarPerfil(PROYECTO_ID, PERFIL_ID, { cupo: 3 });

      expect(perfil.cupo).toBe(3);
    });

    test('quitar el cupo con null no consulta las aceptadas', async () => {
      const perfil = await proyectoService.actualizarPerfil(PROYECTO_ID, PERFIL_ID, {
        cupo: null,
      });

      expect(perfil.cupo).toBeNull();
      expect(colaboracionesRepo.contarAceptadasPorPerfil).not.toHaveBeenCalled();
    });
  });

  test('cambia solo los campos enviados y guarda el proyecto', async () => {
    const perfil = await proyectoService.actualizarPerfil(PROYECTO_ID, PERFIL_ID, {
      descripcion: 'Tester',
    });

    expect(perfil.descripcion).toBe('Tester');
    expect(perfil.modalidades).toEqual(['GRATUITA']);
    expect(perfil.habilidadesRequeridas).toEqual([react]);
    expect(perfil.habilidadesOpcionales).toEqual([node]);
    expect(proyectosRepo.save).toHaveBeenCalledWith(proyecto);
  });

  test('reemplaza el compromiso por una entidad nueva', async () => {
    const perfil = await proyectoService.actualizarPerfil(PROYECTO_ID, PERFIL_ID, {
      compromiso: { unidad: 'HORAS_MENSUALES', cantidad: 5 },
    });

    expect(perfil.compromiso).toBeInstanceOf(Compromiso);
    expect(perfil.compromiso).toEqual({ unidad: 'HORAS_MENSUALES', cantidad: 5 });
  });

  test('busca las habilidades enviadas y las reemplaza', async () => {
    habilidadService.obtenerPorIds.mockResolvedValueOnce([python]).mockResolvedValueOnce([]);

    const perfil = await proyectoService.actualizarPerfil(PROYECTO_ID, PERFIL_ID, {
      habilidadesRequeridasIds: ['h3'],
      habilidadesOpcionalesIds: [],
    });

    expect(habilidadService.obtenerPorIds).toHaveBeenNthCalledWith(1, ['h3']);
    expect(habilidadService.obtenerPorIds).toHaveBeenNthCalledWith(2, []);
    expect(perfil.habilidadesRequeridas).toEqual([python]);
    expect(perfil.habilidadesOpcionales).toEqual([]);
  });

  test('no busca habilidades si no se enviaron', async () => {
    await proyectoService.actualizarPerfil(PROYECTO_ID, PERFIL_ID, {
      modalidades: ['CON_INCENTIVO'],
    });

    expect(habilidadService.obtenerPorIds).not.toHaveBeenCalled();
  });

  test('si una habilidad no existe falla sin guardar', async () => {
    habilidadService.obtenerPorIds.mockRejectedValue(new DatosInvalidosError('No existen'));

    await expect(
      proyectoService.actualizarPerfil(PROYECTO_ID, PERFIL_ID, {
        habilidadesRequeridasIds: [OTRO_ID],
      })
    ).rejects.toThrow(DatosInvalidosError);
    expect(proyectosRepo.save).not.toHaveBeenCalled();
  });

  test('falla con NotFoundError si el proyecto no existe', async () => {
    proyectosRepo.findById.mockResolvedValue(null);

    await expect(
      proyectoService.actualizarPerfil(OTRO_ID, PERFIL_ID, { descripcion: 'Tester' })
    ).rejects.toThrow(NotFoundError);
  });

  test('falla con NotFoundError si el perfil no es del proyecto', async () => {
    await expect(
      proyectoService.actualizarPerfil(PROYECTO_ID, OTRO_ID, { descripcion: 'Tester' })
    ).rejects.toThrow(NotFoundError);
    expect(proyectosRepo.save).not.toHaveBeenCalled();
  });

  test('falla con ProyectoFinalizadoError si el proyecto está finalizado', async () => {
    proyectosRepo.findById.mockResolvedValue(crearProyecto({ estado: Estado.FINALIZADO }));

    await expect(
      proyectoService.actualizarPerfil(PROYECTO_ID, PERFIL_ID, { descripcion: 'Tester' })
    ).rejects.toThrow(ProyectoFinalizadoError);
    expect(proyectosRepo.save).not.toHaveBeenCalled();
  });
});

describe('quitarPerfil', () => {
  test('quita el perfil si no tiene colaboraciones', async () => {
    await proyectoService.quitarPerfil(PROYECTO_ID, PERFIL_ID);

    expect(colaboracionesRepo.existsByPerfil).toHaveBeenCalledWith(PROYECTO_ID, PERFIL_ID);
    expect(proyecto.perfiles).toEqual([]);
    expect(proyectosRepo.save).toHaveBeenCalledWith(proyecto);
  });

  test('falla con PerfilConColaboracionesError si tiene colaboraciones, sin guardar', async () => {
    colaboracionesRepo.existsByPerfil.mockResolvedValue(true);

    await expect(proyectoService.quitarPerfil(PROYECTO_ID, PERFIL_ID)).rejects.toThrow(
      PerfilConColaboracionesError
    );
    expect(proyecto.perfiles).toHaveLength(1);
    expect(proyectosRepo.save).not.toHaveBeenCalled();
  });

  test('falla con NotFoundError si el perfil no existe, sin consultar colaboraciones', async () => {
    await expect(proyectoService.quitarPerfil(PROYECTO_ID, OTRO_ID)).rejects.toThrow(NotFoundError);
    expect(colaboracionesRepo.existsByPerfil).not.toHaveBeenCalled();
  });
});

describe('obtenerLogro', () => {
  test('devuelve el logro del proyecto', async () => {
    const logro = await proyectoService.obtenerLogro(PROYECTO_ID, LOGRO_ID);

    expect(logro.descripcion).toBe('Primer prototipo');
  });

  test('falla con NotFoundError si el logro no es del proyecto', async () => {
    await expect(proyectoService.obtenerLogro(PROYECTO_ID, OTRO_ID)).rejects.toThrow(NotFoundError);
  });

  test('falla con NotFoundError si el proyecto no existe', async () => {
    proyectosRepo.findById.mockResolvedValue(null);

    await expect(proyectoService.obtenerLogro(OTRO_ID, LOGRO_ID)).rejects.toThrow(NotFoundError);
  });
});

describe('actualizarLogro', () => {
  test('cambia solo los campos enviados y guarda el proyecto', async () => {
    const logro = await proyectoService.actualizarLogro(PROYECTO_ID, LOGRO_ID, {
      porcentajeConcrecion: 60,
    });

    expect(logro.porcentajeConcrecion).toBe(60);
    expect(logro.descripcion).toBe('Primer prototipo');
    expect(logro.fecha).toEqual(new Date('2026-09-14T12:00:00.000Z'));
    expect(proyectosRepo.save).toHaveBeenCalledWith(proyecto);
  });

  test('el avance del proyecto refleja el porcentaje actualizado', async () => {
    await proyectoService.actualizarLogro(PROYECTO_ID, LOGRO_ID, { porcentajeConcrecion: 80 });

    expect(proyecto.porcentajeActual()).toBe(80);
  });

  test('cambia la descripción y la fecha', async () => {
    const fecha = new Date('2026-10-01T00:00:00.000Z');

    const logro = await proyectoService.actualizarLogro(PROYECTO_ID, LOGRO_ID, {
      descripcion: 'Prototipo validado',
      fecha,
    });

    expect(logro.descripcion).toBe('Prototipo validado');
    expect(logro.fecha).toBe(fecha);
  });

  test('falla con NotFoundError si el logro no existe, sin guardar', async () => {
    await expect(
      proyectoService.actualizarLogro(PROYECTO_ID, OTRO_ID, { porcentajeConcrecion: 60 })
    ).rejects.toThrow(NotFoundError);
    expect(proyectosRepo.save).not.toHaveBeenCalled();
  });
});

describe('finalizarProyecto', () => {
  const colaboracion = (llevar = () => {}) => {
    const c = new Colaboracion({
      proyecto,
      perfil: proyecto.perfiles[0],
      colaboradora: { id: 'c' },
    });
    llevar(c);
    return c;
  };
  const aceptada = () => colaboracion((c) => c.aceptar());
  const pendiente = () => colaboracion();
  const rechazada = () => colaboracion((c) => c.rechazar());

  beforeEach(() => {
    colaboracionesRepo.findByProyectoId.mockResolvedValue([]);
    colaboracionesRepo.guardarTransiciones.mockResolvedValue(true);
    colaboracionesRepo.findParticipacionesDeProyectos.mockResolvedValue([]);
  });

  test('guarda el proyecto finalizado antes de cerrar sus colaboraciones', async () => {
    await proyectoService.finalizarProyecto(PROYECTO_ID);

    expect(proyecto.estado).toBe(Estado.FINALIZADO);
    const guardado = proyectosRepo.save.mock.invocationCallOrder[0];
    const leidas = colaboracionesRepo.findByProyectoId.mock.invocationCallOrder[0];
    expect(guardado).toBeLessThan(leidas);
  });

  test('finaliza las aceptadas y cancela las pendientes, con bajaPor CIERRE_DEL_PROYECTO', async () => {
    const laAceptada = aceptada();
    const laPendiente = pendiente();
    colaboracionesRepo.findByProyectoId.mockResolvedValue([laAceptada, laPendiente]);

    await proyectoService.finalizarProyecto(PROYECTO_ID);

    expect(colaboracionesRepo.guardarTransiciones).toHaveBeenCalledWith([
      { colaboracion: laAceptada, estadoAnterior: EstadoColaboracion.ACEPTADA },
      { colaboracion: laPendiente, estadoAnterior: EstadoColaboracion.PENDIENTE },
    ]);
    expect(laAceptada.estado).toBe(EstadoColaboracion.FINALIZADA);
    expect(laPendiente.estado).toBe(EstadoColaboracion.CANCELADA);
    expect(laAceptada.bajaPor).toBe(OrigenBaja.CIERRE_DEL_PROYECTO);
    expect(laPendiente.bajaPor).toBe(OrigenBaja.CIERRE_DEL_PROYECTO);
  });

  test('no toca las que ya estaban cerradas', async () => {
    const laRechazada = rechazada();
    colaboracionesRepo.findByProyectoId.mockResolvedValue([laRechazada]);

    await proyectoService.finalizarProyecto(PROYECTO_ID);

    expect(colaboracionesRepo.guardarTransiciones).toHaveBeenCalledWith([]);
    expect(laRechazada.estado).toBe(EstadoColaboracion.RECHAZADA);
  });

  test('si una colaboración cambió en el medio, vuelve a leer y cierra las que faltan', async () => {
    // Primera lectura: seguía pendiente, pero mientras tanto se aceptó
    colaboracionesRepo.findByProyectoId
      .mockResolvedValueOnce([pendiente()])
      .mockResolvedValueOnce([aceptada()]);
    colaboracionesRepo.guardarTransiciones.mockResolvedValueOnce(false).mockResolvedValueOnce(true);

    await proyectoService.finalizarProyecto(PROYECTO_ID);

    expect(colaboracionesRepo.guardarTransiciones).toHaveBeenCalledTimes(2);
    const [[segundoIntento]] = colaboracionesRepo.guardarTransiciones.mock.calls[1];
    expect(segundoIntento.estadoAnterior).toBe(EstadoColaboracion.ACEPTADA);
    expect(segundoIntento.colaboracion.estado).toBe(EstadoColaboracion.FINALIZADA);
  });

  test('si no logra cerrarlas después de varios intentos, falla con ColaboracionModificadaError', async () => {
    colaboracionesRepo.findByProyectoId.mockImplementation(async () => [pendiente()]);
    colaboracionesRepo.guardarTransiciones.mockResolvedValue(false);

    await expect(proyectoService.finalizarProyecto(PROYECTO_ID)).rejects.toThrow(
      ColaboracionModificadaError
    );
    expect(colaboracionesRepo.guardarTransiciones).toHaveBeenCalledTimes(5);
  });

  test('si ya estaba finalizado y no quedó nada en pie, lo devuelve sin guardar nada', async () => {
    proyectosRepo.findById.mockResolvedValue(crearProyecto({ estado: Estado.FINALIZADO }));
    colaboracionesRepo.findByProyectoId.mockResolvedValue([]);
    colaboracionesRepo.guardarTransiciones.mockResolvedValue(true);

    const finalizado = await proyectoService.finalizarProyecto(PROYECTO_ID);

    expect(finalizado.estaFinalizado()).toBe(true);
    expect(proyectosRepo.save).not.toHaveBeenCalled();
    expect(colaboracionesRepo.guardarTransiciones).toHaveBeenCalledWith([]);
  });

  test('si ya estaba finalizado con un cierre a medias, cierra lo que quedó en pie', async () => {
    proyectosRepo.findById.mockResolvedValue(crearProyecto({ estado: Estado.FINALIZADO }));
    const laAceptada = aceptada();
    const laPendiente = pendiente();
    colaboracionesRepo.findByProyectoId.mockResolvedValue([laAceptada, laPendiente]);
    colaboracionesRepo.guardarTransiciones.mockResolvedValue(true);

    await proyectoService.finalizarProyecto(PROYECTO_ID);

    expect(proyectosRepo.save).not.toHaveBeenCalled();
    expect(laAceptada.estado).toBe(EstadoColaboracion.FINALIZADA);
    expect(laPendiente.estado).toBe(EstadoColaboracion.CANCELADA);
    expect(laPendiente.bajaPor).toBe(OrigenBaja.CIERRE_DEL_PROYECTO);
  });

  test('volver a finalizar con otros cambios responde ProyectoFinalizadoError sin tocar nada', async () => {
    proyectosRepo.findById.mockResolvedValue(crearProyecto({ estado: Estado.FINALIZADO }));

    await expect(
      proyectoService.actualizarProyecto(PROYECTO_ID, { estado: Estado.FINALIZADO, titulo: 'Otro' })
    ).rejects.toThrow(ProyectoFinalizadoError);
    expect(proyectosRepo.save).not.toHaveBeenCalled();
    expect(colaboracionesRepo.findByProyectoId).not.toHaveBeenCalled();
  });

  test('el PATCH que edita y finaliza a la vez también cierra las colaboraciones', async () => {
    const laAceptada = aceptada();
    colaboracionesRepo.findByProyectoId.mockResolvedValue([laAceptada]);

    await proyectoService.actualizarProyecto(PROYECTO_ID, {
      titulo: 'Sistema de turnos v2',
      estado: Estado.FINALIZADO,
    });

    expect(proyecto.estado).toBe(Estado.FINALIZADO);
    expect(laAceptada.estado).toBe(EstadoColaboracion.FINALIZADA);
    expect(laAceptada.bajaPor).toBe(OrigenBaja.CIERRE_DEL_PROYECTO);
  });

  test('una edición que no finaliza no toca las colaboraciones', async () => {
    await proyectoService.actualizarProyecto(PROYECTO_ID, { titulo: 'Sistema de turnos v2' });

    expect(colaboracionesRepo.findByProyectoId).not.toHaveBeenCalled();
    expect(colaboracionesRepo.guardarTransiciones).not.toHaveBeenCalled();
  });

  test('editar un proyecto finalizado responde 409 sin tocar las colaboraciones', async () => {
    proyectosRepo.findById.mockResolvedValue(crearProyecto({ estado: Estado.FINALIZADO }));

    await expect(
      proyectoService.actualizarProyecto(PROYECTO_ID, { titulo: 'Otro' })
    ).rejects.toThrow(ProyectoFinalizadoError);
    expect(colaboracionesRepo.findByProyectoId).not.toHaveBeenCalled();
  });
});

describe('listarProyectos: provincia', () => {
  beforeEach(() => {
    proyectosRepo.findAll.mockResolvedValue([proyecto]);
    proyectosRepo.count.mockResolvedValue(1);
    colaboracionesRepo.findParticipacionesDeProyectos.mockResolvedValue([]);
  });

  test('filtra por los colectivos de la provincia (y los nacionales) que resuelve el colectivo', async () => {
    colectivoService.obtenerIdsDeColectivosDeProvincia.mockResolvedValue(['c-1', 'c-nacional']);

    await proyectoService.listarProyectos({ provincia: '14' });

    expect(colectivoService.obtenerIdsDeColectivosDeProvincia).toHaveBeenCalledWith('14');
    const filtros = expect.objectContaining({ colectivoIds: ['c-1', 'c-nacional'] });
    expect(proyectosRepo.findAll).toHaveBeenCalledWith(filtros);
    expect(proyectosRepo.count).toHaveBeenCalledWith(filtros);
  });

  test('sin provincia no consulta colectivos para filtrar', async () => {
    await proyectoService.listarProyectos({});

    expect(colectivoService.obtenerIdsDeColectivosDeProvincia).not.toHaveBeenCalled();
    expect(proyectosRepo.findAll).toHaveBeenCalledWith(
      expect.not.objectContaining({ colectivoIds: expect.anything() })
    );
  });
});

describe('listarProyectosDeColectivo', () => {
  const COLECTIVO_ID = '6acabe06-9094-416c-a1ca-bc7c41000000';

  beforeEach(() => {
    colectivoService.obtenerColectivo.mockResolvedValue({ id: COLECTIVO_ID });
    proyectosRepo.findAll.mockResolvedValue([proyecto]);
    proyectosRepo.count.mockResolvedValue(1);
    colaboracionesRepo.findParticipacionesDeProyectos.mockResolvedValue([]);
  });

  test('filtra por el colectivo y pagina con los valores por defecto', async () => {
    const pagina = await proyectoService.listarProyectosDeColectivo(COLECTIVO_ID);

    expect(proyectosRepo.findAll).toHaveBeenCalledWith(
      expect.objectContaining({ colectivoId: COLECTIVO_ID, pagina: 1, limite: 10 })
    );
    expect(proyectosRepo.count).toHaveBeenCalledWith(
      expect.objectContaining({ colectivoId: COLECTIVO_ID })
    );
    expect(pagina).toEqual({ resultados: [proyecto], pagina: 1, limite: 10, total: 1 });
  });

  test('combina el colectivo con el filtro de estado y la página pedida', async () => {
    await proyectoService.listarProyectosDeColectivo(COLECTIVO_ID, {
      estado: Estado.FINALIZADO,
      pagina: 2,
      limite: 5,
    });

    expect(proyectosRepo.findAll).toHaveBeenCalledWith(
      expect.objectContaining({
        colectivoId: COLECTIVO_ID,
        estado: Estado.FINALIZADO,
        pagina: 2,
        limite: 5,
      })
    );
  });

  test('completa el colectivo dueño de los proyectos con una sola consulta', async () => {
    const colectivo = { id: proyecto.colectivoId, nombre: 'Manos a la obra' };
    colectivoService.obtenerColectivosConUbicacionPorIds.mockResolvedValue([colectivo]);

    const { resultados } = await proyectoService.listarProyectosDeColectivo(COLECTIVO_ID);

    expect(resultados[0].colectivo).toBe(colectivo);
    expect(colectivoService.obtenerColectivosConUbicacionPorIds).toHaveBeenCalledTimes(1);
  });

  test('falla con NotFoundError si el colectivo no existe, sin consultar proyectos', async () => {
    colectivoService.obtenerColectivo.mockRejectedValue(new NotFoundError('No existe'));

    await expect(proyectoService.listarProyectosDeColectivo(OTRO_ID)).rejects.toThrow(
      NotFoundError
    );
    expect(proyectosRepo.findAll).not.toHaveBeenCalled();
  });
});

describe('si otro pedido guardó el proyecto mientras tanto', () => {
  beforeEach(() => {
    proyectosRepo.save.mockResolvedValue(false);
    colaboracionesRepo.findByProyectoId.mockResolvedValue([]);
  });

  test('finalizar responde ProyectoModificadoError y no cierra las colaboraciones', async () => {
    await expect(proyectoService.finalizarProyecto(PROYECTO_ID)).rejects.toThrow(
      ProyectoModificadoError
    );
    expect(colaboracionesRepo.findByProyectoId).not.toHaveBeenCalled();
    expect(colaboracionesRepo.guardarTransiciones).not.toHaveBeenCalled();
  });

  test.each([
    [
      'agregar un logro',
      () =>
        proyectoService.agregarLogro(PROYECTO_ID, {
          descripcion: 'Hito',
          porcentajeConcrecion: 10,
        }),
    ],
    ['editar los datos', () => proyectoService.actualizarProyecto(PROYECTO_ID, { titulo: 'Otro' })],
    ['quitar un logro', () => proyectoService.quitarLogro(PROYECTO_ID, LOGRO_ID)],
  ])('%s responde ProyectoModificadoError', async (_accion, accion) => {
    await expect(accion()).rejects.toThrow(ProyectoModificadoError);
  });
});
