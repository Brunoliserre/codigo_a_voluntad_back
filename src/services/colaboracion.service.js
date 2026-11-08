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
import { EstadoColaboracionInvalidoError } from '../errors/EstadoColaboracionInvalidoError.js';

export const listarColaboraciones = () => colaboracionesRepo.findAll();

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
    const motivo =
      bloqueo.estado === EstadoColaboracion.RECHAZADA ? 'fue rechazada' : 'fue dada de baja';
    throw new PostulacionNoPermitidaError(
      `La colaboradora ya no puede postularse a este proyecto: ${motivo} y no puede volver`
    );
  }

  if (anteriores.some((c) => c.perfil.id === perfilId && c.estaActiva())) {
    throw new PostulacionNoPermitidaError(
      'La colaboradora ya tiene una postulación en curso para este perfil'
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

  if (!perfil.esCubiertoPor(colaboradora)) {
    throw new HabilidadIncompatibleError(perfil.habilidadesRequeridas);
  }

  const anteriores = await colaboracionesRepo.findByProyectoYColaboradora(
    proyecto.id,
    colaboradora.id
  );
  exigirQuePuedaPostularse(anteriores, perfil.id);

  const colaboracion = new Colaboracion({ proyecto, perfil, colaboradora, anonima });
  return colaboracionesRepo.save(colaboracion);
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

// El colectivo acepta una postulación respetando el cupo del perfil.
// Mongo no puede verificar el cupo y guardar en un solo paso (son documentos distintos), así que se
// guarda primero y se vuelve a contar: si por una aceptación simultánea el cupo quedó excedido, esta
// aceptación se deshace. El último en escribir siempre ve el exceso, por lo que el cupo nunca se pasa.
export const aceptar = async (id) => {
  const colaboracion = await cargarPendienteDeProyectoVigente(id, 'aceptar');
  const { proyecto, perfil } = colaboracion;

  const aceptadas = await colaboracionesRepo.contarAceptadasPorPerfil(proyecto.id, perfil.id);
  if (!perfil.tieneCupoDisponible(aceptadas)) throw new CupoCompletoError(perfil.id);

  colaboracion.aceptar();
  await colaboracionesRepo.save(colaboracion);

  const totalAhora = await colaboracionesRepo.contarAceptadasPorPerfil(proyecto.id, perfil.id);
  if (!perfil.tieneCupoDisponible(totalAhora - 1)) {
    colaboracion.deshacerAceptacion();
    await colaboracionesRepo.save(colaboracion);
    throw new CupoCompletoError(perfil.id);
  }

  return colaboracion;
};

export const rechazar = async (id) => {
  const colaboracion = await cargarPendienteDeProyectoVigente(id, 'rechazar');
  colaboracion.rechazar();
  return colaboracionesRepo.save(colaboracion);
};

// La colaboradora retira su propia postulación pendiente
export const cancelar = async (id) => {
  const colaboracion = await cargarPendienteDeProyectoVigente(id, 'cancelar');
  colaboracion.cancelar();
  return colaboracionesRepo.save(colaboracion);
};

// Desanotación: la persona deja el proyecto entero, ya sea porque se va o porque el colectivo la
// da de baja. Sus aceptadas quedan FINALIZADAS (liberan cupo y quitan el acceso al contacto) y sus
// pendientes CANCELADAS. Todos los cambios se hacen primero en memoria y se guardan juntos.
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
  for (const colaboracion of activas) {
    if (colaboracion.estaAceptada()) colaboracion.finalizar({ origen, motivo, fecha });
    else colaboracion.cancelar(fecha);
  }

  return colaboracionesRepo.saveAll(activas);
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

export const crearColaboracion = async ({
  proyectoId,
  perfilId,
  colaboradoraId,
  anonima = false,
}) => {
  const { proyecto, perfil, colaboradora } = await cargarReferencias({
    proyectoId,
    perfilId,
    colaboradoraId,
  });

  if (proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(proyecto.id);
  }

  if (!perfil.esCubiertoPor(colaboradora)) {
    throw new HabilidadIncompatibleError(perfil.habilidadesRequeridas);
  }

  // Este alta directa es previa a las postulaciones: la colaboración nace aceptada
  const colaboracion = new Colaboracion({
    proyecto,
    perfil,
    colaboradora,
    anonima,
    estado: EstadoColaboracion.ACEPTADA,
    fechaInicio: new Date(),
  });
  await colaboracionesRepo.save(colaboracion);

  return colaboracion;
};

export const obtenerContacto = async (id) => {
  const colaboracion = await obtenerColaboracion(id);
  return colaboracion.colaboradora.mediosDeContacto;
};

export const listarPorProyecto = async (proyectoId) => {
  await proyectoService.obtenerProyecto(proyectoId);
  return colaboracionesRepo.findByProyectoId(proyectoId);
};

export const listarPorColaboradora = async (colaboradoraId) => {
  await colaboradoraService.obtenerColaboradora(colaboradoraId);
  return colaboracionesRepo.findByColaboradora(colaboradoraId);
};
