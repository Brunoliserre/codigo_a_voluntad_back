import * as colaboracionesRepo from '../repositories/colaboracion.repository.js';
import * as proyectoService from './proyecto.service.js';
import * as colaboradoraService from './colaboradora.service.js';
import { Colaboracion } from '../domain/colaboracion/colaboracion.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { ProyectoFinalizadoError } from '../errors/ProyectoFinalizadoError.js';
import { HabilidadIncompatibleError } from '../errors/HabilidadIncompatibleError.js';

export const listarColaboraciones = () => colaboracionesRepo.findAll();

export const obtenerColaboracion = (id) =>
  colaboracionesRepo.findById(id).then((colaboracion) => {
    if (!colaboracion) throw new NotFoundError(`No existe la colaboración con el id ${id}`);
    return colaboracion;
  });

export const crearColaboracion = ({ proyectoId, colaboradoraId }) =>
  // En secuencia (y no con Promise.all): si no existen ni el proyecto ni la colaboradora,
  // siempre se informa primero el proyecto, sin depender del timing.
  proyectoService.obtenerProyecto(proyectoId).then((proyecto) =>
    colaboradoraService.obtenerColaboradora(colaboradoraId).then((colaboradora) => {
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
      return colaboracionesRepo
        .save(colaboracion)
        .then(() => {
          proyecto.cargarColaboracion(colaboracion);
          return proyectoService.guardar(proyecto);
        })
        .then(() => {
          colaboradora.cargarColaboracion(colaboracion);
          return colaboradoraService.guardar(colaboradora);
        })
        .then(() => colaboracion);
    })
  );

export const obtenerContacto = (id) =>
  obtenerColaboracion(id).then((colaboracion) => colaboracion.colaboradora.datoContacto);
