import * as proyectosRepo from '../repositories/proyecto.repository.js';
import * as colectivoService from './colectivo.service.js';
import * as habilidadService from './habilidad.service.js';
import { Proyecto } from '../domain/proyecto/proyecto.js';
import { Compromiso } from '../domain/compromiso/compromiso.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { ProyectoFinalizadoError } from '../errors/ProyectoFinalizadoError.js';

export const listarProyectos = async () => proyectosRepo.findAll();

export const obtenerProyecto = async (id) => {
  const proyecto = await proyectosRepo.findById(id);
  if (!proyecto) throw new NotFoundError(`No existe el proyecto con el id ${id}`);
  return proyecto;
};

export const crearProyecto = async ({
  titulo,
  descripcion,
  compromiso,
  modalidades = [],
  habilidadIds = [],
  colectivoId,
}) => {
  // En secuencia (y no con Promise.all) para que, si fallan las dos búsquedas,
  // siempre se informe primero el colectivo: con Promise.all el error dependería del timing.
  const colectivo = await colectivoService.obtenerColectivo(colectivoId);
  const habilidades = await habilidadService.obtenerPorIds(habilidadIds);

  const proyecto = new Proyecto({
    titulo,
    descripcion,
    compromiso: new Compromiso(compromiso),
    modalidades,
    habilidades,
    colectivoId: colectivo.id,
  });

  await proyectosRepo.save(proyecto);

  colectivo.cargarProyecto(proyecto);
  await colectivoService.guardar(colectivo);

  return proyecto;
};

export const finalizarProyecto = async (id) => {
  const proyecto = await obtenerProyecto(id);

  if (proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(id, `El proyecto con el id ${id} ya está finalizado`);
  }

  proyecto.finalizar();
  return proyectosRepo.save(proyecto);
};

export const guardar = async (proyecto) => proyectosRepo.save(proyecto);