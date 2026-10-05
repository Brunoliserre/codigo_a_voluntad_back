import * as colaboracionesRepo from '../repositories/colaboracion.repository.js';
import * as proyectoService from './proyecto.service.js';
import * as colaboradoraService from './colaboradora.service.js';
import { Colaboracion } from '../domain/colaboracion/colaboracion.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { ProyectoFinalizadoError } from '../errors/ProyectoFinalizadoError.js';
import { HabilidadIncompatibleError } from '../errors/HabilidadIncompatibleError.js';

export const listarColaboraciones = () => colaboracionesRepo.findAll();

export const obtenerColaboracion = async (id) => {
  const colaboracion = await colaboracionesRepo.findById(id);
  if (!colaboracion) throw new NotFoundError(`No existe la colaboración con el id ${id}`);
  return colaboracion;
};

export const crearColaboracion = async ({ proyectoId, colaboradoraId }) => {
  const proyecto = await proyectoService.obtenerProyecto(proyectoId);
  const colaboradora = await colaboradoraService.obtenerColaboradora(colaboradoraId);

  if (proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(proyecto.id);
  }

  const tieneHabilidad = proyecto.habilidades.some((hp) =>
    colaboradora.habilidades.some((hc) => hc.codigo === hp.codigo)
  );

  if (!tieneHabilidad) {
    throw new HabilidadIncompatibleError(proyecto.habilidades);
  }

  const colaboracion = new Colaboracion({ proyecto, colaboradora });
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