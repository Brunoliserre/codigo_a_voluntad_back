import { jest, beforeEach, describe, expect, test } from '@jest/globals';

jest.unstable_mockModule('../../src/repositories/colaboracion.repository.js', () => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  findByProyectoYColaboradora: jest.fn(),
  save: jest.fn(),
}));

jest.unstable_mockModule('../../src/services/proyecto.service.js', () => ({
  obtenerProyecto: jest.fn(),
  guardar: jest.fn(),
}));

jest.unstable_mockModule('../../src/services/colaboradora.service.js', () => ({
  obtenerColaboradora: jest.fn(),
  guardar: jest.fn(),
}));

const colaboracionesRepo = await import('../../src/repositories/colaboracion.repository.js');
const proyectoService = await import('../../src/services/proyecto.service.js');
const colaboradoraService = await import('../../src/services/colaboradora.service.js');
const colaboracionService = await import('../../src/services/colaboracion.service.js');

const { Proyecto } = await import('../../src/domain/proyecto/proyecto.js');
const { Perfil } = await import('../../src/domain/perfil/perfil.js');
const { Colaboradora } = await import('../../src/domain/colaboradora/colaboradora.js');
const { Habilidad } = await import('../../src/domain/habilidad/habilidad.js');
const { Estado } = await import('../../src/domain/proyecto/estado.js');
const { Colaboracion } = await import('../../src/domain/colaboracion/colaboracion.js');
const { EstadoColaboracion, OrigenBaja } =
  await import('../../src/domain/colaboracion/estado-colaboracion.js');

const { ReferenciaInexistenteError } =
  await import('../../src/errors/ReferenciaInexistenteError.js');
const { ProyectoFinalizadoError } = await import('../../src/errors/ProyectoFinalizadoError.js');
const { HabilidadIncompatibleError } =
  await import('../../src/errors/HabilidadIncompatibleError.js');
const { BusquedaCerradaError } = await import('../../src/errors/BusquedaCerradaError.js');
const { PostulacionNoPermitidaError } =
  await import('../../src/errors/PostulacionNoPermitidaError.js');

const PROYECTO_ID = '507f1f77-bcf8-46cd-a799-439011000000';
const PERFIL_ID = '507f191e-810c-4197-a29d-e860ea000000';
const COLABORADORA_ID = '65f0a1b2-c3d4-4e5f-a607-182930000000';
const OTRO_ID = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';

const react = new Habilidad({ titulo: 'React', codigo: 'desarrollo_web_react' });
const python = new Habilidad({ titulo: 'Python', codigo: 'desarrollo_python' });

const crearPerfil = (habilidadesRequeridas = [react]) =>
  new Perfil({
    id: PERFIL_ID,
    descripcion: 'Frontend',
    habilidadesRequeridas,
    habilidadesOpcionales: [],
  });

const crearProyecto = ({ perfiles = [crearPerfil()], estado = Estado.ACTIVO } = {}) =>
  new Proyecto({
    id: PROYECTO_ID,
    titulo: 'Sistema de turnos',
    descripcion: 'Para el centro de salud',
    estado,
    perfiles,
  });

const crearColaboradora = (habilidades = [react]) =>
  new Colaboradora({ id: COLABORADORA_ID, nombre: 'Ana', apellido: 'Pérez', habilidades });

const dadoQueExisten = (proyecto, colaboradora) => {
  proyectoService.obtenerProyecto.mockResolvedValue(proyecto);
  colaboradoraService.obtenerColaboradora.mockResolvedValue(colaboradora);
};

const crear = (extra = {}) =>
  colaboracionService.crearColaboracion({
    proyectoId: PROYECTO_ID,
    perfilId: PERFIL_ID,
    colaboradoraId: COLABORADORA_ID,
    ...extra,
  });

beforeEach(() => {
  jest.clearAllMocks();
  colaboracionesRepo.save.mockImplementation((c) => Promise.resolve(c));
  colaboracionesRepo.findByProyectoYColaboradora.mockResolvedValue([]);
  proyectoService.guardar.mockResolvedValue(undefined);
  colaboradoraService.guardar.mockResolvedValue(undefined);
});

describe('crearColaboracion', () => {
  test('crea la colaboración cuando la colaboradora cubre el perfil', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());

    const colaboracion = await crear();

    expect(colaboracionesRepo.save).toHaveBeenCalledTimes(1);
    expect(colaboracion.perfil.id).toBe(PERFIL_ID);
    expect(colaboracion.anonima).toBe(false);
  });

  test('crea la colaboración como anónima cuando se pide', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());

    expect((await crear({ anonima: true })).anonima).toBe(true);
  });

  test('rechaza si el perfil no pertenece al proyecto y no guarda nada', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());

    await expect(crear({ perfilId: OTRO_ID })).rejects.toThrow(ReferenciaInexistenteError);

    expect(colaboracionesRepo.save).not.toHaveBeenCalled();
  });

  test('rechaza si el proyecto está finalizado y no guarda nada', async () => {
    dadoQueExisten(crearProyecto({ estado: Estado.FINALIZADO }), crearColaboradora());

    await expect(crear()).rejects.toThrow(ProyectoFinalizadoError);

    expect(colaboracionesRepo.save).not.toHaveBeenCalled();
  });

  test('rechaza si la colaboradora no cubre el perfil y no guarda nada', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora([python]));

    await expect(crear()).rejects.toThrow(HabilidadIncompatibleError);

    expect(colaboracionesRepo.save).not.toHaveBeenCalled();
  });

  test('informa primero el proyecto si no existen ni el proyecto ni la colaboradora', async () => {
    proyectoService.obtenerProyecto.mockRejectedValue(new Error('No existe el proyecto'));
    colaboradoraService.obtenerColaboradora.mockRejectedValue(
      new Error('No existe la colaboradora')
    );

    await expect(crear()).rejects.toThrow('No existe el proyecto');
  });
});

describe('postular', () => {
  const postular = (extra = {}) =>
    colaboracionService.postular({
      proyectoId: PROYECTO_ID,
      perfilId: PERFIL_ID,
      colaboradoraId: COLABORADORA_ID,
      ...extra,
    });

  // Una colaboración anterior de la misma persona en el proyecto, en el estado indicado
  const anterior = (estado, perfil = crearPerfil()) => {
    const colaboracion = new Colaboracion({
      proyecto: crearProyecto({ perfiles: [perfil] }),
      perfil,
      colaboradora: crearColaboradora(),
    });
    if (estado === EstadoColaboracion.ACEPTADA) colaboracion.aceptar();
    if (estado === EstadoColaboracion.RECHAZADA) colaboracion.rechazar();
    if (estado === EstadoColaboracion.CANCELADA) colaboracion.cancelar();
    if (estado === EstadoColaboracion.FINALIZADA) {
      colaboracion.aceptar();
      colaboracion.finalizar({ origen: OrigenBaja.COLABORADORA });
    }
    return colaboracion;
  };

  test('crea la postulación pendiente, sin inicio, y la guarda', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());

    const colaboracion = await postular();

    expect(colaboracionesRepo.save).toHaveBeenCalledWith(colaboracion);
    expect(colaboracion.estado).toBe(EstadoColaboracion.PENDIENTE);
    expect(colaboracion.fechaInicio).toBeNull();
    expect(colaboracion.perfil.id).toBe(PERFIL_ID);
    expect(colaboracion.colaboradora.id).toBe(COLABORADORA_ID);
    expect(colaboracion.anonima).toBe(false);
  });

  test('permite postularse como anónima', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());

    expect((await postular({ anonima: true })).anonima).toBe(true);
  });

  test('rechaza si el perfil no pertenece al proyecto y no guarda nada', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());

    await expect(postular({ perfilId: OTRO_ID })).rejects.toThrow(ReferenciaInexistenteError);

    expect(colaboracionesRepo.save).not.toHaveBeenCalled();
  });

  test('rechaza si el proyecto está finalizado', async () => {
    dadoQueExisten(crearProyecto({ estado: Estado.FINALIZADO }), crearColaboradora());

    await expect(postular()).rejects.toThrow(ProyectoFinalizadoError);

    expect(colaboracionesRepo.save).not.toHaveBeenCalled();
  });

  test('rechaza si la búsqueda está cerrada', async () => {
    const proyecto = crearProyecto();
    proyecto.cerrarBusqueda();
    dadoQueExisten(proyecto, crearColaboradora());

    await expect(postular()).rejects.toThrow(BusquedaCerradaError);

    expect(colaboracionesRepo.save).not.toHaveBeenCalled();
  });

  test('rechaza si la fecha de cierre de la búsqueda ya pasó', async () => {
    const proyecto = crearProyecto();
    proyecto.abrirBusqueda(new Date('2020-01-01'));
    dadoQueExisten(proyecto, crearColaboradora());

    await expect(postular()).rejects.toThrow(BusquedaCerradaError);
  });

  test.each([Estado.PAUSADO, Estado.CANCELADO])(
    'rechaza si el proyecto está %s, aunque la búsqueda esté abierta',
    async (estado) => {
      dadoQueExisten(crearProyecto({ estado }), crearColaboradora());

      await expect(postular()).rejects.toThrow(BusquedaCerradaError);
    }
  );

  test('acepta postularse hasta la fecha de cierre', async () => {
    const proyecto = crearProyecto();
    proyecto.abrirBusqueda(new Date(Date.now() + 60_000));
    dadoQueExisten(proyecto, crearColaboradora());

    await expect(postular()).resolves.toBeInstanceOf(Colaboracion);
  });

  test('rechaza si la colaboradora no cubre el perfil', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora([python]));

    await expect(postular()).rejects.toThrow(HabilidadIncompatibleError);

    expect(colaboracionesRepo.save).not.toHaveBeenCalled();
  });

  test('la búsqueda cerrada se informa antes que una habilidad incompatible', async () => {
    const proyecto = crearProyecto();
    proyecto.cerrarBusqueda();
    dadoQueExisten(proyecto, crearColaboradora([python]));

    await expect(postular()).rejects.toThrow(BusquedaCerradaError);
  });

  test.each([EstadoColaboracion.PENDIENTE, EstadoColaboracion.ACEPTADA])(
    'rechaza si ya tiene una postulación %s para el mismo perfil',
    async (estado) => {
      dadoQueExisten(crearProyecto(), crearColaboradora());
      colaboracionesRepo.findByProyectoYColaboradora.mockResolvedValue([anterior(estado)]);

      await expect(postular()).rejects.toThrow(PostulacionNoPermitidaError);

      expect(colaboracionesRepo.save).not.toHaveBeenCalled();
    }
  );

  test.each([EstadoColaboracion.RECHAZADA, EstadoColaboracion.FINALIZADA])(
    'rechaza si tuvo una postulación %s en el proyecto, aunque sea de otro perfil',
    async (estado) => {
      const otroPerfil = new Perfil({ id: OTRO_ID, descripcion: 'Backend' });
      dadoQueExisten(
        crearProyecto({ perfiles: [crearPerfil(), otroPerfil] }),
        crearColaboradora()
      );
      colaboracionesRepo.findByProyectoYColaboradora.mockResolvedValue([
        anterior(estado, otroPerfil),
      ]);

      await expect(postular()).rejects.toThrow(PostulacionNoPermitidaError);

      expect(colaboracionesRepo.save).not.toHaveBeenCalled();
    }
  );

  test('puede volver a postularse si canceló su postulación anterior', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());
    colaboracionesRepo.findByProyectoYColaboradora.mockResolvedValue([
      anterior(EstadoColaboracion.CANCELADA),
    ]);

    await expect(postular()).resolves.toBeInstanceOf(Colaboracion);
  });

  test('puede postularse a otro perfil del mismo proyecto si la anterior sigue en curso', async () => {
    const otroPerfil = new Perfil({
      id: OTRO_ID,
      descripcion: 'Backend',
      habilidadesRequeridas: [react],
    });
    dadoQueExisten(
      crearProyecto({ perfiles: [crearPerfil(), otroPerfil] }),
      crearColaboradora()
    );
    colaboracionesRepo.findByProyectoYColaboradora.mockResolvedValue([
      anterior(EstadoColaboracion.ACEPTADA),
    ]);

    await expect(postular({ perfilId: OTRO_ID })).resolves.toBeInstanceOf(Colaboracion);
  });
});
