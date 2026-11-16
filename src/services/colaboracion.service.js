import * as colaboracionesRepo from '../repositories/colaboracion.repository.js';
import * as proyectoService from './proyecto.service.js';
import * as colaboradoraService from './colaboradora.service.js';
import { comoReferencia } from './referencia.js';
import { Colaboracion } from '../domain/colaboracion/colaboracion.js';
import { EstadoColaboracion, OrigenBaja } from '../domain/colaboracion/estado-colaboracion.js';
import { DatosInvalidosError } from '../errors/DatosInvalidosError.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { ReferenciaInexistenteError } from '../errors/ReferenciaInexistenteError.js';
import { ProyectoFinalizadoError } from '../errors/ProyectoFinalizadoError.js';
import { HabilidadIncompatibleError } from '../errors/HabilidadIncompatibleError.js';
import { BusquedaCerradaError } from '../errors/BusquedaCerradaError.js';
import { PostulacionNoPermitidaError } from '../errors/PostulacionNoPermitidaError.js';
import { CupoCompletoError } from '../errors/CupoCompletoError.js';
import { ColaboracionModificadaError } from '../errors/ColaboracionModificadaError.js';
import { Codigo } from '../errors/codigos.js';
import { EstadoColaboracionInvalidoError } from '../errors/EstadoColaboracionInvalidoError.js';

// Devuelve una página de resultados junto con el total, igual que el resto de los listados
export const listarColaboraciones = async ({ pagina = 1, limite = 10, orden } = {}) => {
  const [resultados, total] = await Promise.all([
    colaboracionesRepo.findAllParticipaciones({ pagina, limite, orden }),
    colaboracionesRepo.countParticipaciones(),
  ]);
  return { resultados, pagina, limite, total };
};

// Una por id con el mismo criterio: si no es una participación responde 404, igual que si no
// existiera, para no revelar que hubo una postulación
export const obtenerColaboracionPublica = async (id) => {
  const colaboracion = await colaboracionesRepo.findById(id);
  if (!colaboracion?.esParticipacion()) {
    throw new NotFoundError(`No existe la colaboración con el id ${id}`);
  }
  return colaboracion;
};

export const obtenerColaboracion = async (id) => {
  const colaboracion = await colaboracionesRepo.findById(id);
  if (!colaboracion) throw new NotFoundError(`No existe la colaboración con el id ${id}`);
  return colaboracion;
};

const cargarReferencias = async ({ proyectoId, perfilId, colaboradoraId }) => {
  // En secuencia (y no con Promise.all): si no existen ni el proyecto ni la colaboradora,
  // siempre se informa primero el proyecto, sin depender del timing.
  const proyecto = await comoReferencia(() => proyectoService.obtenerProyecto(proyectoId));
  const colaboradora = await comoReferencia(() =>
    colaboradoraService.obtenerColaboradora(colaboradoraId)
  );

  const perfil = proyecto.buscarPerfil(perfilId);
  if (!perfil) {
    throw new ReferenciaInexistenteError(
      `No existe el perfil con el id ${perfilId} en el proyecto ${proyectoId}`
    );
  }

  return { proyecto, perfil, colaboradora };
};

// Un rechazo o una baja anteriores en el proyecto son permanentes. Aparte, no puede haber dos
// postulaciones en pie para el mismo perfil.
const exigirQuePuedaPostularse = (anteriores, perfilId) => {
  const bloqueo = anteriores.find((c) => c.impideNuevasPostulaciones());
  if (bloqueo) {
    const fueRechazada = bloqueo.estado === EstadoColaboracion.RECHAZADA;
    const motivo = fueRechazada ? 'fue rechazada' : 'fue dada de baja';
    throw new PostulacionNoPermitidaError(
      `La colaboradora ya no puede postularse a este proyecto: ${motivo} y no puede volver`,
      fueRechazada ? Codigo.POSTULACION_RECHAZADA : Codigo.POSTULACION_DADA_DE_BAJA
    );
  }

  if (anteriores.some((c) => c.perfil.id === perfilId && c.estaActiva())) {
    throw new PostulacionNoPermitidaError(
      'La colaboradora ya tiene una postulación en curso para este perfil',
      Codigo.POSTULACION_EN_CURSO
    );
  }
};

// La colaboradora se postula para un perfil y queda PENDIENTE de revisión del colectivo
export const postular = async ({ proyectoId, perfilId, colaboradoraId, anonima = false }) => {
  const { proyecto, perfil, colaboradora } = await cargarReferencias({
    proyectoId,
    perfilId,
    colaboradoraId,
  });

  if (proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(proyecto.id);
  }

  if (!proyecto.aceptaPostulaciones()) {
    throw new BusquedaCerradaError(proyecto.id);
  }

  // El proyecto busca, pero este perfil no: su búsqueda está cerrada o venció
  if (!perfil.aceptaPostulaciones()) {
    throw new BusquedaCerradaError(proyecto.id, 'El perfil no está recibiendo postulaciones');
  }

  if (!perfil.esCubiertoPor(colaboradora)) {
    throw new HabilidadIncompatibleError(perfil.habilidadesRequeridas);
  }

  const anteriores = await colaboracionesRepo.findByProyectoYColaboradora(
    proyecto.id,
    colaboradora.id
  );
  exigirQuePuedaPostularse(anteriores, perfil.id);

  const colaboracion = new Colaboracion({ proyecto, perfil, colaboradora, anonima });
  // La verificación de arriba no alcanza si dos postulaciones iguales llegan a la vez: el índice
  // único de Mongo decide cuál queda
  if (!(await colaboracionesRepo.crearPostulacion(colaboracion))) {
    throw new PostulacionNoPermitidaError(
      'La colaboradora ya tiene una postulación en curso para este perfil',
      Codigo.POSTULACION_EN_CURSO
    );
  }

  // El proyecto se revisó al principio, pero pudo finalizarse mientras tanto. El cierre guarda el
  // proyecto y recién después lee sus colaboraciones: si esta postulación se creó entre esos dos
  // pasos, el cierre no la vio. Por eso, ya creada, se vuelve a leer el proyecto. Si está finalizado,
  // se borra la postulación y se responde 409, como si hubiera llegado después del cierre. Entre los
  // dos controles no queda hueco: o el cierre la ve, o esta lectura ve el proyecto finalizado
  if ((await proyectoService.obtenerProyecto(proyecto.id)).estaFinalizado()) {
    await colaboracionesRepo.deleteById(colaboracion.id);
    throw new ProyectoFinalizadoError(proyecto.id);
  }
  return colaboracion;
};

const cargarPendienteDeProyectoVigente = async (id, accion) => {
  const colaboracion = await obtenerColaboracion(id);
  if (colaboracion.proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(colaboracion.proyecto.id);
  }
  if (!colaboracion.estaPendiente()) {
    throw new EstadoColaboracionInvalidoError(accion, colaboracion.estado);
  }
  return colaboracion;
};

// Los cambios de estado se leen, se aplican en memoria y se guardan con la condición de que en Mongo
// la colaboración siga como se leyó. Si otra operación llegó antes (el colectivo acepta mientras la
// persona cancela), no se la pisa: se responde 409 con el estado en que quedó.
const exigirTransicion = async (guardada, colaboracion, accion) => {
  if (guardada) return colaboracion;
  const actual = await obtenerColaboracion(colaboracion.id);
  throw new EstadoColaboracionInvalidoError(accion, actual.estado);
};

// El colectivo acepta una postulación respetando el cupo del perfil. El repositorio reserva un
// lugar del cupo de forma atómica: con aceptaciones simultáneas entra exactamente una por lugar libre.
export const aceptar = async (id) => {
  const colaboracion = await cargarPendienteDeProyectoVigente(id, 'aceptar');

  colaboracion.aceptar();
  const resultado = await colaboracionesRepo.aceptarPendiente(
    colaboracion,
    colaboracion.perfil.cupo
  );

  const { ResultadoAceptacion } = colaboracionesRepo;
  if (resultado === ResultadoAceptacion.SIN_LUGAR) {
    throw new CupoCompletoError(colaboracion.perfil.id);
  }
  return exigirTransicion(resultado === ResultadoAceptacion.ACEPTADA, colaboracion, 'aceptar');
};

export const rechazar = async (id) => {
  const colaboracion = await cargarPendienteDeProyectoVigente(id, 'rechazar');
  colaboracion.rechazar();
  const guardada = await colaboracionesRepo.guardarTransicion(
    colaboracion,
    EstadoColaboracion.PENDIENTE
  );
  return exigirTransicion(guardada, colaboracion, 'rechazar');
};

// La colaboradora retira su propia postulación pendiente
export const cancelar = async (id) => {
  const colaboracion = await cargarPendienteDeProyectoVigente(id, 'cancelar');
  colaboracion.cancelar();
  const guardada = await colaboracionesRepo.guardarTransicion(
    colaboracion,
    EstadoColaboracion.PENDIENTE
  );
  return exigirTransicion(guardada, colaboracion, 'cancelar');
};

// Desanotación: la persona deja el proyecto entero, ya sea porque se va o porque el colectivo la
// da de baja. Sus aceptadas quedan FINALIZADAS (liberan cupo y quitan el acceso al contacto) y sus
// pendientes CANCELADAS. Los cambios se hacen primero en memoria y se mandan juntos a Mongo en un
// solo pedido, que no es una transacción: cada colaboración se guarda por separado y solo si sigue
// en el estado en que se leyó.
export const desanotar = async ({ proyectoId, colaboradoraId, origen, motivo = null }) => {
  const proyecto = await comoReferencia(() => proyectoService.obtenerProyecto(proyectoId));
  await comoReferencia(() => colaboradoraService.obtenerColaboradora(colaboradoraId));

  if (proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(proyecto.id);
  }

  const activas = (
    await colaboracionesRepo.findByProyectoYColaboradora(proyecto.id, colaboradoraId)
  ).filter((c) => c.estaActiva());

  if (activas.length === 0) {
    throw new NotFoundError('La colaboradora no tiene colaboraciones activas en este proyecto');
  }

  const fecha = new Date();
  const cambios = activas.map((colaboracion) => {
    const estadoAnterior = colaboracion.estado;
    if (colaboracion.estaAceptada()) colaboracion.finalizar({ origen, motivo, fecha });
    else colaboracion.cancelar(fecha);
    return { colaboracion, estadoAnterior };
  });

  if (!(await colaboracionesRepo.guardarTransiciones(cambios))) {
    throw new ColaboracionModificadaError();
  }
  return activas;
};

// --- Cambios de estado de una postulación, según quién los pide ---
// La URL ya dice de qué proyecto o de qué colaboradora se trata, y los middlewares verificaron que
// la sesión le pertenece. Acá falta comprobar que la postulación realmente sea de ese proyecto o de
// esa colaboradora: si no, bastaría pasar el id de una postulación ajena. Se responde 404 y no 403
// para no revelar que existe.
const postulacionDelProyecto = async (proyectoId, id) => {
  const colaboracion = await obtenerColaboracion(id);
  if (colaboracion.proyecto.id !== proyectoId) {
    throw new NotFoundError(
      `No existe la postulación con el id ${id} en el proyecto ${proyectoId}`
    );
  }
  return colaboracion;
};

const postulacionDeLaColaboradora = async (colaboradoraId, id) => {
  const colaboracion = await obtenerColaboracion(id);
  if (colaboracion.colaboradora.id !== colaboradoraId) {
    throw new NotFoundError(`No existe la postulación con el id ${id} de la colaboradora`);
  }
  return colaboracion;
};

// FINALIZADA es la desanotación: solo corresponde a una postulación aceptada y alcanza a todas las
// colaboraciones en pie de la persona en el proyecto
const darDeBaja = async (colaboracion, { origen, motivo }) => {
  if (!colaboracion.estaAceptada()) {
    throw new EstadoColaboracionInvalidoError('dar de baja', colaboracion.estado);
  }
  const resueltas = await desanotar({
    proyectoId: colaboracion.proyecto.id,
    colaboradoraId: colaboracion.colaboradora.id,
    origen,
    motivo,
  });
  return resueltas.find((c) => c.id === colaboracion.id);
};

// El colectivo acepta, rechaza o da de baja una postulación de su proyecto
export const resolverPostulacion = async ({ proyectoId, id, estado, motivo = null }) => {
  const colaboracion = await postulacionDelProyecto(proyectoId, id);

  switch (estado) {
    case EstadoColaboracion.ACEPTADA:
      return aceptar(colaboracion.id);
    case EstadoColaboracion.RECHAZADA:
      return rechazar(colaboracion.id);
    case EstadoColaboracion.FINALIZADA:
      return darDeBaja(colaboracion, { origen: OrigenBaja.COLECTIVO, motivo });
    default:
      throw new DatosInvalidosError(`El colectivo no puede pasar una postulación a ${estado}`);
  }
};

// La colaboradora cancela su postulación pendiente o se da de baja de una aceptada
export const resolverPostulacionPropia = async ({ colaboradoraId, id, estado, motivo = null }) => {
  const colaboracion = await postulacionDeLaColaboradora(colaboradoraId, id);

  switch (estado) {
    case EstadoColaboracion.CANCELADA:
      return cancelar(colaboracion.id);
    case EstadoColaboracion.FINALIZADA:
      return darDeBaja(colaboracion, { origen: OrigenBaja.COLABORADORA, motivo });
    default:
      throw new DatosInvalidosError(`La colaboradora no puede pasar una postulación a ${estado}`);
  }
};

// Devuelven una página de resultados junto con el total, igual que el resto de los listados
export const listarPorProyecto = async (proyectoId, { pagina = 1, limite = 10, orden } = {}) => {
  await proyectoService.obtenerProyecto(proyectoId);
  const [resultados, total] = await Promise.all([
    colaboracionesRepo.findByProyectoId(proyectoId, { pagina, limite, orden }),
    colaboracionesRepo.countByProyectoId(proyectoId),
  ]);
  return { resultados, pagina, limite, total };
};

export const listarPorColaboradora = async (
  colaboradoraId,
  { pagina = 1, limite = 10, orden } = {}
) => {
  await colaboradoraService.obtenerColaboradora(colaboradoraId);
  const [resultados, total] = await Promise.all([
    colaboracionesRepo.findByColaboradora(colaboradoraId, { pagina, limite, orden }),
    colaboracionesRepo.countByColaboradora(colaboradoraId),
  ]);
  return { resultados, pagina, limite, total };
};
