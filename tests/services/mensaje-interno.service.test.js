import { jest, beforeEach, describe, expect, test } from '@jest/globals';

jest.unstable_mockModule('../../src/repositories/mensaje-interno.repository.js', () => ({
  findById: jest.fn(),
  findByColaboradoraId: jest.fn(),
  save: jest.fn(),
}));

jest.unstable_mockModule('../../src/services/proyecto.service.js', () => ({
  obtenerProyecto: jest.fn(),
}));

jest.unstable_mockModule('../../src/services/colaboradora.service.js', () => ({
  obtenerColaboradora: jest.fn(),
}));

jest.unstable_mockModule('../../src/services/notificacion.service.js', () => ({
  replicarPorMedioExterno: jest.fn(),
}));

const mensajesRepo = await import('../../src/repositories/mensaje-interno.repository.js');
const proyectoService = await import('../../src/services/proyecto.service.js');
const colaboradoraService = await import('../../src/services/colaboradora.service.js');
const notificacionService = await import('../../src/services/notificacion.service.js');
const mensajeService = await import('../../src/services/mensaje-interno.service.js');

const { Proyecto } = await import('../../src/domain/proyecto/proyecto.js');
const { Perfil } = await import('../../src/domain/perfil/perfil.js');
const { Colaboradora } = await import('../../src/domain/colaboradora/colaboradora.js');
const { Habilidad } = await import('../../src/domain/habilidad/habilidad.js');
const { MensajeInterno } = await import('../../src/domain/mensajeria/mensaje-interno.js');
const { IntentoDeEnvio } = await import('../../src/domain/mensajeria/intento-de-envio.js');
const { EstadoDeEnvio } = await import('../../src/domain/mensajeria/estado-de-envio.js');
const { EstadoEntregaExterna } =
  await import('../../src/domain/mensajeria/estado-entrega-externa.js');
const { MedioDeContacto } = await import('../../src/domain/colaboradora/medio-de-contacto.js');
const { TipoMedioDeContacto } =
  await import('../../src/domain/colaboradora/tipo-medio-de-contacto.js');
const { Estado } = await import('../../src/domain/proyecto/estado.js');

const { NotFoundError } = await import('../../src/errors/NotFoundError.js');
const { ReferenciaInexistenteError } =
  await import('../../src/errors/ReferenciaInexistenteError.js');
const { ProyectoFinalizadoError } = await import('../../src/errors/ProyectoFinalizadoError.js');
const { MensajeriaNoAceptadaError } = await import('../../src/errors/MensajeriaNoAceptadaError.js');
const { SinMediosDeContactoError } = await import('../../src/errors/SinMediosDeContactoError.js');

const COLECTIVO_ID = '507f1f77-bcf8-46cd-a799-439011000000';
const PROYECTO_ID = '507f191e-810c-4197-a29d-e860ea000000';
const PERFIL_ID = '65f0a1b2-c3d4-4e5f-a607-182931000000';
const COLABORADORA_ID = '65f0a1b2-c3d4-4e5f-a607-182930000000';
const MENSAJE_ID = '6ac8368e-b9e0-4b81-a2ef-cc0001000000';
const OTRO_ID = '6ac8368e-b9e0-4b81-a2ef-ccffff000000';

const react = new Habilidad({ titulo: 'React', codigo: 'desarrollo_web_react' });

const crearProyecto = ({ estado = Estado.ACTIVO } = {}) =>
  new Proyecto({
    id: PROYECTO_ID,
    titulo: 'Sistema de turnos',
    descripcion: 'Para el centro de salud',
    estado,
    colectivoId: COLECTIVO_ID,
    perfiles: [
      new Perfil({
        id: PERFIL_ID,
        descripcion: 'Frontend',
        habilidadesRequeridas: [react],
        habilidadesOpcionales: [],
      }),
    ],
  });

const crearColaboradora = ({
  aceptaMensajesInternos = true,
  aceptaNotificacionesExternas = false,
  mediosDeContacto = [],
} = {}) =>
  new Colaboradora({
    id: COLABORADORA_ID,
    nombre: 'Ana',
    apellido: 'Pérez',
    aceptaMensajesInternos,
    aceptaNotificacionesExternas,
    mediosDeContacto,
  });

const crearMensaje = (extra = {}) =>
  new MensajeInterno({
    id: MENSAJE_ID,
    colectivoId: COLECTIVO_ID,
    colaboradoraId: COLABORADORA_ID,
    proyectoId: PROYECTO_ID,
    contenido: 'Hola, ¿te sumás?',
    ...extra,
  });

const dadoQueExisten = (proyecto, colaboradora) => {
  proyectoService.obtenerProyecto.mockResolvedValue(proyecto);
  colaboradoraService.obtenerColaboradora.mockResolvedValue(colaboradora);
};

const enviar = (extra = {}) =>
  mensajeService.enviarMensaje(COLABORADORA_ID, {
    proyectoId: PROYECTO_ID,
    contenido: 'Hola, ¿te sumás?',
    ...extra,
  });

beforeEach(() => {
  jest.resetAllMocks();
  mensajesRepo.save.mockImplementation((m) => Promise.resolve(m));
  notificacionService.replicarPorMedioExterno.mockResolvedValue(EstadoEntregaExterna.NO_APLICA);
});

describe('enviarMensaje', () => {
  test('guarda el mensaje con el colectivo dueño del proyecto como remitente', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());

    const mensaje = await enviar();

    expect(mensajesRepo.save).toHaveBeenCalledTimes(1);
    expect(mensaje.colectivoId).toBe(COLECTIVO_ID);
    expect(mensaje.colaboradoraId).toBe(COLABORADORA_ID);
    expect(mensaje.proyectoId).toBe(PROYECTO_ID);
    expect(mensaje.contenido).toBe('Hola, ¿te sumás?');
    expect(mensaje.leido).toBe(false);
  });

  test('sin perfilId, el mensaje no apunta a ningún perfil', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());

    expect((await enviar()).perfilId).toBeNull();
  });

  test('con un perfilId del proyecto, lo guarda en el mensaje', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());

    expect((await enviar({ perfilId: PERFIL_ID })).perfilId).toBe(PERFIL_ID);
  });

  test('rechaza con 422 si la colaboradora no aceptó mensajes y no guarda nada', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora({ aceptaMensajesInternos: false }));

    await expect(enviar()).rejects.toThrow(MensajeriaNoAceptadaError);

    expect(mensajesRepo.save).not.toHaveBeenCalled();
  });

  test('rechaza si el perfil no pertenece al proyecto y no guarda nada', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora());

    await expect(enviar({ perfilId: OTRO_ID })).rejects.toThrow(ReferenciaInexistenteError);

    expect(mensajesRepo.save).not.toHaveBeenCalled();
  });

  test('rechaza si el proyecto está finalizado y no guarda nada', async () => {
    dadoQueExisten(crearProyecto({ estado: Estado.FINALIZADO }), crearColaboradora());

    await expect(enviar()).rejects.toThrow(ProyectoFinalizadoError);

    expect(mensajesRepo.save).not.toHaveBeenCalled();
  });

  test('informa el proyecto finalizado antes que la falta de consentimiento', async () => {
    dadoQueExisten(
      crearProyecto({ estado: Estado.FINALIZADO }),
      crearColaboradora({ aceptaMensajesInternos: false })
    );

    await expect(enviar()).rejects.toThrow(ProyectoFinalizadoError);
  });

  test('rechaza si la colaboradora no existe y no guarda nada', async () => {
    colaboradoraService.obtenerColaboradora.mockRejectedValue(new NotFoundError('No existe'));

    await expect(enviar()).rejects.toThrow(NotFoundError);

    expect(mensajesRepo.save).not.toHaveBeenCalled();
  });

  test('informa primero la colaboradora si no existen ni ella ni el proyecto', async () => {
    colaboradoraService.obtenerColaboradora.mockRejectedValue(
      new Error('No existe la colaboradora')
    );
    proyectoService.obtenerProyecto.mockRejectedValue(new Error('No existe el proyecto'));

    await expect(enviar()).rejects.toThrow('No existe la colaboradora');
  });

  test('rechaza si el proyecto no existe y no guarda nada', async () => {
    colaboradoraService.obtenerColaboradora.mockResolvedValue(crearColaboradora());
    proyectoService.obtenerProyecto.mockRejectedValue(new NotFoundError('No existe'));

    await expect(enviar()).rejects.toThrow(ReferenciaInexistenteError);

    expect(mensajesRepo.save).not.toHaveBeenCalled();
  });
});

describe('listarMensajes', () => {
  test('devuelve la bandeja de la colaboradora pasando los filtros al repositorio', async () => {
    colaboradoraService.obtenerColaboradora.mockResolvedValue(crearColaboradora());
    mensajesRepo.findByColaboradoraId.mockResolvedValue([crearMensaje()]);

    const mensajes = await mensajeService.listarMensajes(COLABORADORA_ID, { leido: false });

    expect(mensajes).toHaveLength(1);
    expect(mensajesRepo.findByColaboradoraId).toHaveBeenCalledWith(COLABORADORA_ID, {
      leido: false,
    });
  });

  test('falla si la colaboradora no existe y no consulta mensajes', async () => {
    colaboradoraService.obtenerColaboradora.mockRejectedValue(new NotFoundError('No existe'));

    await expect(mensajeService.listarMensajes(COLABORADORA_ID)).rejects.toThrow(NotFoundError);

    expect(mensajesRepo.findByColaboradoraId).not.toHaveBeenCalled();
  });
});

describe('marcarComoLeido', () => {
  test('marca el mensaje como leído y lo guarda', async () => {
    mensajesRepo.findById.mockResolvedValue(crearMensaje());

    const mensaje = await mensajeService.marcarComoLeido(COLABORADORA_ID, MENSAJE_ID);

    expect(mensaje.leido).toBe(true);
    expect(mensajesRepo.save).toHaveBeenCalledWith(mensaje);
  });

  test('falla con 404 si el mensaje no existe y no guarda nada', async () => {
    mensajesRepo.findById.mockResolvedValue(null);

    await expect(mensajeService.marcarComoLeido(COLABORADORA_ID, MENSAJE_ID)).rejects.toThrow(
      NotFoundError
    );

    expect(mensajesRepo.save).not.toHaveBeenCalled();
  });

  test('falla con 404 si el mensaje es de otra colaboradora y no guarda nada', async () => {
    mensajesRepo.findById.mockResolvedValue(crearMensaje({ colaboradoraId: OTRO_ID }));

    await expect(mensajeService.marcarComoLeido(COLABORADORA_ID, MENSAJE_ID)).rejects.toThrow(
      NotFoundError
    );

    expect(mensajesRepo.save).not.toHaveBeenCalled();
  });
});

describe('enviarMensaje con notificaciones externas', () => {
  const email = new MedioDeContacto({ tipo: TipoMedioDeContacto.EMAIL, valor: 'ana@mail.com' });
  const conExternas = (extra = {}) =>
    crearColaboradora({ aceptaNotificacionesExternas: true, mediosDeContacto: [email], ...extra });

  const replicar = () => notificacionService.replicarPorMedioExterno;

  test('sin consentimiento externo no replica, aunque tenga medios registrados', async () => {
    dadoQueExisten(crearProyecto(), crearColaboradora({ mediosDeContacto: [email] }));

    const mensaje = await enviar();

    expect(replicar()).not.toHaveBeenCalled();
    expect(mensaje.intentosDeEnvio).toEqual([]);
    expect(mensaje.estadoEntregaExterna()).toBe(EstadoEntregaExterna.NO_APLICA);
    expect(mensajesRepo.save).toHaveBeenCalledTimes(1);
  });

  test('con consentimiento externo y medios, replica una vez con la colaboradora y el mensaje', async () => {
    const colaboradora = conExternas();
    dadoQueExisten(crearProyecto(), colaboradora);

    await enviar();

    expect(replicar()).toHaveBeenCalledTimes(1);
    expect(replicar()).toHaveBeenCalledWith(colaboradora, expect.any(MensajeInterno));
  });

  test('replica antes de guardar, así se guarda una sola vez con los intentos incluidos', async () => {
    dadoQueExisten(crearProyecto(), conExternas());
    replicar().mockImplementation(async (_colaboradora, mensaje) => {
      mensaje.registrarIntento(
        new IntentoDeEnvio({ tipoMedio: TipoMedioDeContacto.EMAIL, estado: EstadoDeEnvio.ENVIADO })
      );
      return EstadoEntregaExterna.ENVIADA;
    });

    await enviar();

    expect(mensajesRepo.save).toHaveBeenCalledTimes(1);
    expect(replicar().mock.invocationCallOrder[0]).toBeLessThan(
      mensajesRepo.save.mock.invocationCallOrder[0]
    );
    const guardado = mensajesRepo.save.mock.calls[0][0];
    expect(guardado.intentosDeEnvio).toHaveLength(1);
    expect(guardado.estadoEntregaExterna()).toBe(EstadoEntregaExterna.ENVIADA);
  });

  test('si fallan todos los medios, el mensaje interno igual se guarda con estado FALLIDA', async () => {
    dadoQueExisten(crearProyecto(), conExternas());
    replicar().mockImplementation(async (_colaboradora, mensaje) => {
      mensaje.registrarIntento(
        new IntentoDeEnvio({ tipoMedio: TipoMedioDeContacto.EMAIL, estado: EstadoDeEnvio.FALLIDO })
      );
      return EstadoEntregaExterna.FALLIDA;
    });

    const mensaje = await enviar();

    expect(mensajesRepo.save).toHaveBeenCalledTimes(1);
    expect(mensaje.estadoEntregaExterna()).toBe(EstadoEntregaExterna.FALLIDA);
  });

  test('con consentimiento externo y sin medios rechaza con 422 y no replica ni guarda', async () => {
    dadoQueExisten(crearProyecto(), conExternas({ mediosDeContacto: [] }));

    await expect(enviar()).rejects.toThrow(SinMediosDeContactoError);

    expect(replicar()).not.toHaveBeenCalled();
    expect(mensajesRepo.save).not.toHaveBeenCalled();
  });

  test('sin consentimiento interno informa eso antes que la falta de medios', async () => {
    dadoQueExisten(
      crearProyecto(),
      conExternas({ aceptaMensajesInternos: false, mediosDeContacto: [] })
    );

    await expect(enviar()).rejects.toThrow(MensajeriaNoAceptadaError);

    expect(replicar()).not.toHaveBeenCalled();
  });

  test('un proyecto finalizado se informa antes que cualquier regla de consentimiento', async () => {
    dadoQueExisten(
      crearProyecto({ estado: Estado.FINALIZADO }),
      conExternas({ mediosDeContacto: [] })
    );

    await expect(enviar()).rejects.toThrow(ProyectoFinalizadoError);

    expect(replicar()).not.toHaveBeenCalled();
  });
});
