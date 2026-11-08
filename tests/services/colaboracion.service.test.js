import { jest, beforeEach, describe, expect, test } from '@jest/globals';

jest.unstable_mockModule('../../src/repositories/colaboracion.repository.js', () => ({
  findAll: jest.fn(),
  findById: jest.fn(),
  findByProyectoYColaboradora: jest.fn(),
  contarAceptadasPorPerfil: jest.fn(),
  save: jest.fn(),
  saveAll: jest.fn(),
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

const { CupoCompletoError } = await import('../../src/errors/CupoCompletoError.js');
const { EstadoColaboracionInvalidoError } =
  await import('../../src/errors/EstadoColaboracionInvalidoError.js');
const { NotFoundError } = await import('../../src/errors/NotFoundError.js');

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
  colaboracionesRepo.saveAll.mockImplementation((cs) => Promise.resolve(cs));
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
      dadoQueExisten(crearProyecto({ perfiles: [crearPerfil(), otroPerfil] }), crearColaboradora());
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
    dadoQueExisten(crearProyecto({ perfiles: [crearPerfil(), otroPerfil] }), crearColaboradora());
    colaboracionesRepo.findByProyectoYColaboradora.mockResolvedValue([
      anterior(EstadoColaboracion.ACEPTADA),
    ]);

    await expect(postular({ perfilId: OTRO_ID })).resolves.toBeInstanceOf(Colaboracion);
  });
});

describe('aceptar, rechazar y cancelar', () => {
  const postulacion = ({ estado = EstadoColaboracion.PENDIENTE, cupo = null, proyecto } = {}) => {
    const perfil = crearPerfil();
    perfil.cambiarCupo(cupo);
    return new Colaboracion({
      proyecto: proyecto ?? crearProyecto({ perfiles: [perfil] }),
      perfil,
      colaboradora: crearColaboradora(),
      estado,
    });
  };

  const dadoQueLaPostulacionEs = (colaboracion) =>
    colaboracionesRepo.findById.mockResolvedValue(colaboracion);

  beforeEach(() => {
    colaboracionesRepo.contarAceptadasPorPerfil.mockResolvedValue(0);
  });

  describe('aceptar', () => {
    test('acepta una pendiente y la guarda con fecha de inicio', async () => {
      const colaboracion = postulacion();
      dadoQueLaPostulacionEs(colaboracion);
      colaboracionesRepo.contarAceptadasPorPerfil.mockResolvedValueOnce(0).mockResolvedValueOnce(1);

      const resultado = await colaboracionService.aceptar(colaboracion.id);

      expect(resultado.estado).toBe(EstadoColaboracion.ACEPTADA);
      expect(resultado.fechaInicio).toBeInstanceOf(Date);
      expect(colaboracionesRepo.save).toHaveBeenCalledTimes(1);
    });

    test('con el cupo completo falla y no guarda', async () => {
      const colaboracion = postulacion({ cupo: 1 });
      dadoQueLaPostulacionEs(colaboracion);
      colaboracionesRepo.contarAceptadasPorPerfil.mockResolvedValue(1);

      await expect(colaboracionService.aceptar(colaboracion.id)).rejects.toThrow(CupoCompletoError);

      expect(colaboracion.estado).toBe(EstadoColaboracion.PENDIENTE);
      expect(colaboracionesRepo.save).not.toHaveBeenCalled();
    });

    test('si al verificar el cupo se excedió por una aceptación simultánea, la deshace', async () => {
      const colaboracion = postulacion({ cupo: 1 });
      dadoQueLaPostulacionEs(colaboracion);
      colaboracionesRepo.contarAceptadasPorPerfil.mockResolvedValueOnce(0).mockResolvedValueOnce(2);

      await expect(colaboracionService.aceptar(colaboracion.id)).rejects.toThrow(CupoCompletoError);

      expect(colaboracion.estado).toBe(EstadoColaboracion.PENDIENTE);
      expect(colaboracion.fechaInicio).toBeNull();
      expect(colaboracionesRepo.save).toHaveBeenCalledTimes(2);
    });

    test('un perfil sin cupo acepta sin límite', async () => {
      const colaboracion = postulacion({ cupo: null });
      dadoQueLaPostulacionEs(colaboracion);
      colaboracionesRepo.contarAceptadasPorPerfil.mockResolvedValue(50);

      const resultado = await colaboracionService.aceptar(colaboracion.id);

      expect(resultado.estado).toBe(EstadoColaboracion.ACEPTADA);
    });

    test.each([
      EstadoColaboracion.ACEPTADA,
      EstadoColaboracion.RECHAZADA,
      EstadoColaboracion.FINALIZADA,
      EstadoColaboracion.CANCELADA,
    ])('no acepta una colaboración %s', async (estado) => {
      const colaboracion = postulacion({ estado });
      dadoQueLaPostulacionEs(colaboracion);

      await expect(colaboracionService.aceptar(colaboracion.id)).rejects.toThrow(
        EstadoColaboracionInvalidoError
      );
      expect(colaboracionesRepo.save).not.toHaveBeenCalled();
    });

    test('no acepta en un proyecto finalizado', async () => {
      const colaboracion = postulacion({ proyecto: crearProyecto({ estado: Estado.FINALIZADO }) });
      dadoQueLaPostulacionEs(colaboracion);

      await expect(colaboracionService.aceptar(colaboracion.id)).rejects.toThrow(
        ProyectoFinalizadoError
      );
    });

    test('falla con NotFoundError si la postulación no existe', async () => {
      colaboracionesRepo.findById.mockResolvedValue(null);

      await expect(colaboracionService.aceptar(OTRO_ID)).rejects.toThrow(NotFoundError);
    });
  });

  describe('rechazar', () => {
    test('rechaza una pendiente y la guarda', async () => {
      const colaboracion = postulacion();
      dadoQueLaPostulacionEs(colaboracion);

      const resultado = await colaboracionService.rechazar(colaboracion.id);

      expect(resultado.estado).toBe(EstadoColaboracion.RECHAZADA);
      expect(resultado.fechaFin).toBeInstanceOf(Date);
      expect(colaboracionesRepo.save).toHaveBeenCalledWith(colaboracion);
    });

    test('no rechaza una aceptada', async () => {
      const colaboracion = postulacion({ estado: EstadoColaboracion.ACEPTADA });
      dadoQueLaPostulacionEs(colaboracion);

      await expect(colaboracionService.rechazar(colaboracion.id)).rejects.toThrow(
        EstadoColaboracionInvalidoError
      );
    });

    test('no rechaza en un proyecto finalizado', async () => {
      const colaboracion = postulacion({ proyecto: crearProyecto({ estado: Estado.FINALIZADO }) });
      dadoQueLaPostulacionEs(colaboracion);

      await expect(colaboracionService.rechazar(colaboracion.id)).rejects.toThrow(
        ProyectoFinalizadoError
      );
    });
  });

  describe('cancelar', () => {
    test('cancela una pendiente y la guarda', async () => {
      const colaboracion = postulacion();
      dadoQueLaPostulacionEs(colaboracion);

      const resultado = await colaboracionService.cancelar(colaboracion.id);

      expect(resultado.estado).toBe(EstadoColaboracion.CANCELADA);
      expect(resultado.fechaFin).toBeInstanceOf(Date);
      expect(colaboracionesRepo.save).toHaveBeenCalledWith(colaboracion);
    });

    test('no cancela una rechazada', async () => {
      const colaboracion = postulacion({ estado: EstadoColaboracion.RECHAZADA });
      dadoQueLaPostulacionEs(colaboracion);

      await expect(colaboracionService.cancelar(colaboracion.id)).rejects.toThrow(
        EstadoColaboracionInvalidoError
      );
    });
  });
});

describe('desanotar', () => {
  const colaboracionEn = (estado, perfil = crearPerfil()) =>
    new Colaboracion({
      proyecto: crearProyecto({ perfiles: [perfil] }),
      perfil,
      colaboradora: crearColaboradora(),
      estado,
    });

  const desanotar = (extra = {}) =>
    colaboracionService.desanotar({
      proyectoId: PROYECTO_ID,
      colaboradoraId: COLABORADORA_ID,
      origen: OrigenBaja.COLABORADORA,
      ...extra,
    });

  beforeEach(() => {
    dadoQueExisten(crearProyecto(), crearColaboradora());
  });

  test('finaliza las aceptadas con origen y motivo, y las guarda juntas', async () => {
    const aceptada = colaboracionEn(EstadoColaboracion.ACEPTADA);
    colaboracionesRepo.findByProyectoYColaboradora.mockResolvedValue([aceptada]);

    await desanotar({ origen: OrigenBaja.COLECTIVO, motivo: 'Sin respuesta' });

    expect(aceptada.estado).toBe(EstadoColaboracion.FINALIZADA);
    expect(aceptada.bajaPor).toBe(OrigenBaja.COLECTIVO);
    expect(aceptada.motivoBaja).toBe('Sin respuesta');
    expect(aceptada.fechaFin).toBeInstanceOf(Date);
    expect(colaboracionesRepo.saveAll).toHaveBeenCalledWith([aceptada]);
  });

  test('cancela las pendientes', async () => {
    const pendiente = colaboracionEn(EstadoColaboracion.PENDIENTE);
    colaboracionesRepo.findByProyectoYColaboradora.mockResolvedValue([pendiente]);

    await desanotar();

    expect(pendiente.estado).toBe(EstadoColaboracion.CANCELADA);
  });

  test('en un mismo pedido resuelve aceptadas y pendientes, y deja las finales como están', async () => {
    const aceptada = colaboracionEn(EstadoColaboracion.ACEPTADA);
    const pendiente = colaboracionEn(EstadoColaboracion.PENDIENTE);
    const rechazada = colaboracionEn(EstadoColaboracion.RECHAZADA);
    colaboracionesRepo.findByProyectoYColaboradora.mockResolvedValue([
      aceptada,
      pendiente,
      rechazada,
    ]);

    const resultado = await desanotar();

    expect(resultado).toEqual([aceptada, pendiente]);
    expect(rechazada.estado).toBe(EstadoColaboracion.RECHAZADA);
  });

  test('sin colaboraciones activas falla con NotFoundError y no guarda', async () => {
    colaboracionesRepo.findByProyectoYColaboradora.mockResolvedValue([
      colaboracionEn(EstadoColaboracion.CANCELADA),
    ]);

    await expect(desanotar()).rejects.toThrow(NotFoundError);
    expect(colaboracionesRepo.saveAll).not.toHaveBeenCalled();
  });

  test('en un proyecto finalizado falla', async () => {
    dadoQueExisten(crearProyecto({ estado: Estado.FINALIZADO }), crearColaboradora());

    await expect(desanotar()).rejects.toThrow(ProyectoFinalizadoError);
  });

  test('si no existe el proyecto falla con ReferenciaInexistenteError', async () => {
    proyectoService.obtenerProyecto.mockRejectedValue(new NotFoundError('No existe el proyecto'));

    await expect(desanotar()).rejects.toThrow(ReferenciaInexistenteError);
  });
});

describe('resolverPostulacion y resolverPostulacionPropia', () => {
  const OTRO_PROYECTO_ID = '11111111-2222-4333-8444-555555555555';

  const postulacion = (estado) => {
    const perfil = crearPerfil();
    return new Colaboracion({
      proyecto: crearProyecto({ perfiles: [perfil] }),
      perfil,
      colaboradora: crearColaboradora(),
      estado,
    });
  };

  beforeEach(() => {
    colaboracionesRepo.contarAceptadasPorPerfil.mockResolvedValue(0);
    dadoQueExisten(crearProyecto(), crearColaboradora());
  });

  describe('resolverPostulacion (colectivo)', () => {
    const resolver = (colaboracion, estado, motivo) =>
      colaboracionService.resolverPostulacion({
        proyectoId: PROYECTO_ID,
        id: colaboracion.id,
        estado,
        motivo,
      });

    test('ACEPTADA acepta la postulación', async () => {
      const colaboracion = postulacion(EstadoColaboracion.PENDIENTE);
      colaboracionesRepo.findById.mockResolvedValue(colaboracion);
      colaboracionesRepo.contarAceptadasPorPerfil.mockResolvedValueOnce(0).mockResolvedValueOnce(1);

      const resultado = await resolver(colaboracion, 'ACEPTADA');

      expect(resultado.estado).toBe(EstadoColaboracion.ACEPTADA);
    });

    test('RECHAZADA rechaza la postulación', async () => {
      const colaboracion = postulacion(EstadoColaboracion.PENDIENTE);
      colaboracionesRepo.findById.mockResolvedValue(colaboracion);

      expect((await resolver(colaboracion, 'RECHAZADA')).estado).toBe(EstadoColaboracion.RECHAZADA);
    });

    test('FINALIZADA da de baja a una aceptada con origen COLECTIVO y devuelve esa postulación', async () => {
      const colaboracion = postulacion(EstadoColaboracion.ACEPTADA);
      colaboracionesRepo.findById.mockResolvedValue(colaboracion);
      colaboracionesRepo.findByProyectoYColaboradora.mockResolvedValue([colaboracion]);

      const resultado = await resolver(colaboracion, 'FINALIZADA', 'Sin respuesta');

      expect(resultado).toBe(colaboracion);
      expect(resultado.estado).toBe(EstadoColaboracion.FINALIZADA);
      expect(resultado.bajaPor).toBe(OrigenBaja.COLECTIVO);
      expect(resultado.motivoBaja).toBe('Sin respuesta');
    });

    test('FINALIZADA sobre una pendiente falla', async () => {
      const colaboracion = postulacion(EstadoColaboracion.PENDIENTE);
      colaboracionesRepo.findById.mockResolvedValue(colaboracion);

      await expect(resolver(colaboracion, 'FINALIZADA')).rejects.toThrow(
        EstadoColaboracionInvalidoError
      );
      expect(colaboracionesRepo.saveAll).not.toHaveBeenCalled();
    });

    test('una postulación de otro proyecto responde NotFoundError y no cambia nada', async () => {
      const colaboracion = postulacion(EstadoColaboracion.PENDIENTE);
      colaboracionesRepo.findById.mockResolvedValue(colaboracion);

      await expect(
        colaboracionService.resolverPostulacion({
          proyectoId: OTRO_PROYECTO_ID,
          id: colaboracion.id,
          estado: 'RECHAZADA',
        })
      ).rejects.toThrow(NotFoundError);

      expect(colaboracion.estado).toBe(EstadoColaboracion.PENDIENTE);
      expect(colaboracionesRepo.save).not.toHaveBeenCalled();
    });
  });

  describe('resolverPostulacionPropia (colaboradora)', () => {
    const resolver = (colaboracion, estado, extra = {}) =>
      colaboracionService.resolverPostulacionPropia({
        colaboradoraId: COLABORADORA_ID,
        id: colaboracion.id,
        estado,
        ...extra,
      });

    test('CANCELADA cancela una pendiente', async () => {
      const colaboracion = postulacion(EstadoColaboracion.PENDIENTE);
      colaboracionesRepo.findById.mockResolvedValue(colaboracion);

      expect((await resolver(colaboracion, 'CANCELADA')).estado).toBe(EstadoColaboracion.CANCELADA);
    });

    test('FINALIZADA la da de baja con origen COLABORADORA', async () => {
      const colaboracion = postulacion(EstadoColaboracion.ACEPTADA);
      colaboracionesRepo.findById.mockResolvedValue(colaboracion);
      colaboracionesRepo.findByProyectoYColaboradora.mockResolvedValue([colaboracion]);

      const resultado = await resolver(colaboracion, 'FINALIZADA', { motivo: 'Me mudo' });

      expect(resultado.bajaPor).toBe(OrigenBaja.COLABORADORA);
      expect(resultado.motivoBaja).toBe('Me mudo');
    });

    test('la postulación de otra colaboradora responde NotFoundError y no cambia nada', async () => {
      const colaboracion = postulacion(EstadoColaboracion.PENDIENTE);
      colaboracionesRepo.findById.mockResolvedValue(colaboracion);

      await expect(
        colaboracionService.resolverPostulacionPropia({
          colaboradoraId: OTRO_ID,
          id: colaboracion.id,
          estado: 'CANCELADA',
        })
      ).rejects.toThrow(NotFoundError);

      expect(colaboracion.estado).toBe(EstadoColaboracion.PENDIENTE);
    });
  });
});
