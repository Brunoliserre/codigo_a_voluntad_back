import * as colaboracionesRepo from '../repositories/colaboracion.repository.js';
import * as proyectoService from './proyecto.service.js';
import * as colaboradoraService from './colaboradora.service.js';
import { Colaboracion } from '../domain/colaboracion/colaboracion.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { ProyectoFinalizadoError } from '../errors/ProyectoFinalizadoError.js';
import { HabilidadIncompatibleError } from '../errors/HabilidadIncompatibleError.js';

// Una sola definición de "encajar en un perfil", compartida con las búsquedas:
// alcanza con tener al menos una de las habilidades requeridas.
export const encajaEnPerfil = (colaboradora, perfil) =>
  perfil.habilidadesRequeridas.some((hr) =>
    colaboradora.habilidades.some((h) => h.codigo === hr.codigo)
  );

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
  const proyecto = await proyectoService.obtenerProyecto(proyectoId);
  const colaboradora = await colaboradoraService.obtenerColaboradora(colaboradoraId);

  const perfil = proyecto.buscarPerfil(perfilId);
  if (!perfil) {
    throw new NotFoundError(
      `No existe el perfil con el id ${perfilId} en el proyecto ${proyectoId}`
    );
  }

  if (proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(proyecto.id);
  }

  if (!encajaEnPerfil(colaboradora, perfil)) {
    throw new HabilidadIncompatibleError(perfil.habilidadesRequeridas);
  }

  const colaboracion = new Colaboracion({ proyecto, perfil, colaboradora, anonima });
  await colaboracionesRepo.save(colaboracion);

  proyecto.cargarColaboracion(colaboracion);
  await proyectoService.guardar(proyecto);

  colaboradora.cargarColaboracion(colaboracion);
  await colaboradoraService.guardar(colaboradora);

  return colaboracion;
};

export const obtenerContacto = async (id) => {
  const colaboracion = await obtenerColaboracion(id);
  return colaboracion.colaboradora.datoContacto;
};
