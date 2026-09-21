import * as proyectosRepo from '../repositories/proyecto.repository.js';
import * as colectivoService from './colectivo.service.js';
import * as habilidadService from './habilidad.service.js';
import { Proyecto } from '../domain/proyecto/proyecto.js';
import { Compromiso } from '../domain/compromiso/compromiso.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { ProyectoFinalizadoError } from '../errors/ProyectoFinalizadoError.js';

export const listarProyectos = () => proyectosRepo.findAll();

export const obtenerProyecto = (id) =>
  proyectosRepo.findById(id).then((proyecto) => {
    if (!proyecto) throw new NotFoundError(`No existe el proyecto con el id ${id}`);
    return proyecto;
  });

export const crearProyecto = ({
  titulo,
  descripcion,
  compromiso,
  modalidades = [],
  habilidadIds = [],
  colectivoId,
}) =>
  // Se encadena en secuencia (y no con Promise.all) para que, si fallan las dos búsquedas,
  // siempre se informe primero el colectivo: con Promise.all el error dependería del timing.
  colectivoService.obtenerColectivo(colectivoId).then((colectivo) =>
    habilidadService.obtenerPorIds(habilidadIds).then((habilidades) => {
      const proyecto = new Proyecto({
        titulo,
        descripcion,
        compromiso: new Compromiso(compromiso),
        modalidades,
        habilidades,
        colectivoId: colectivo.id,
      });

      return proyectosRepo
        .save(proyecto)
        .then(() => {
          colectivo.cargarProyecto(proyecto);
          return colectivoService.guardar(colectivo);
        })
        .then(() => proyecto);
    })
  );

export const finalizarProyecto = (id) =>
  obtenerProyecto(id).then((proyecto) => {
    if (proyecto.estaFinalizado()) {
      throw new ProyectoFinalizadoError(id, `El proyecto con el id ${id} ya está finalizado`);
    }

    proyecto.finalizar();
    return proyectosRepo.save(proyecto);
  });

export const guardar = (proyecto) => proyectosRepo.save(proyecto);
