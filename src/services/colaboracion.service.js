import * as colaboracionesRepo from '../repositories/colaboracion.repository.js';
import * as proyectoService from './proyecto.service.js';
import * as colaboradoraService from './colaboradora.service.js';
import { Colaboracion } from '../domain/colaboracion/colaboracion.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { DatosInvalidosError } from '../errors/DatosInvalidosError.js';
import { ProyectoFinalizadoError } from '../errors/ProyectoFinalizadoError.js';
import { HabilidadIncompatibleError } from '../errors/HabilidadIncompatibleError.js';

export const listarColaboraciones = () => colaboracionesRepo.findAll();

export const obtenerColaboracion = (id) => {
  const colaboracion = colaboracionesRepo.findById(id);
  if (!colaboracion) throw new NotFoundError(`No existe la colaboración con el id ${id}`, 'COLABORACION_NOT_FOUND');
  return colaboracion;
};

export const crearColaboracion = ({ proyectoId, colaboradoraId }) => {
  if (!proyectoId || !colaboradoraId) {
    throw new DatosInvalidosError('proyectoId y colaboradoraId son requeridos');
  }

  const proyecto = proyectoService.obtenerProyecto(proyectoId);
  const colaboradora = colaboradoraService.obtenerColaboradora(colaboradoraId);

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
  colaboracionesRepo.save(colaboracion);

  proyecto.colaboraciones.push(colaboracion);
  proyectoService.guardar(proyecto);

  colaboradora.colaboraciones.push(colaboracion);
  colaboradoraService.guardar(colaboradora);

  return colaboracion;
};

export const obtenerContacto = (id) => obtenerColaboracion(id).colaboradora.datoContacto;