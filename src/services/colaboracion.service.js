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

export const listarColaboraciones = () => colaboracionesRepo.findAll();

export const obtenerColaboracion = async (id) => {
  const colaboracion = await colaboracionesRepo.findById(id);
  if (!colaboracion) throw new NotFoundError(`No existe la colaboración con el id ${id}`);
  return colaboracion;
};

export const crearColaboracion = async ({
  proyectoId,
  perfilId,
  colaboradoraId,
  anonima = false,
}) => {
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
