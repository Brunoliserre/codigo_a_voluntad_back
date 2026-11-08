import * as colaboracionesRepo from '../repositories/colaboracion.repository.js';
import * as proyectoService from './proyecto.service.js';
import * as colaboradoraService from './colaboradora.service.js';
import { comoReferencia } from './referencia.js';
import { Colaboracion } from '../domain/colaboracion/colaboracion.js';
import { EstadoColaboracion } from '../domain/colaboracion/estado-colaboracion.js';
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
