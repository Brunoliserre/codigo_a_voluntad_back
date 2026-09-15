import * as proyectosRepo from '../repositories/proyecto.repository.js';
import * as colectivoService from './colectivo.service.js';
import * as habilidadService from './habilidad.service.js';
import { Proyecto } from '../domain/proyecto/proyecto.js';
import { Compromiso } from '../domain/compromiso/compromiso.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { DatosInvalidosError } from '../errors/DatosInvalidosError.js';
import { ProyectoFinalizadoError } from '../errors/ProyectoFinalizadoError.js';

export const listarProyectos = () => proyectosRepo.findAll();

export const obtenerProyecto = (id) => {
  const proyecto = proyectosRepo.findById(id);
  if (!proyecto)
    throw new NotFoundError(`No existe el proyecto con el id ${id}`, 'PROYECTO_NOT_FOUND');
  return proyecto;
};

export const crearProyecto = ({
  titulo,
  descripcion,
  compromiso,
  modalidades = [],
  habilidadIds = [],
  colectivoId,
}) => {
  if (!titulo || !descripcion || !compromiso || !colectivoId) {
    throw new DatosInvalidosError('titulo, descripcion, compromiso y colectivoId son requeridos');
  }

  const colectivo = colectivoService.obtenerColectivo(colectivoId);
  const habilidades = habilidadService.obtenerPorIds(habilidadIds);

  const proyecto = new Proyecto({
    titulo,
    descripcion,
    compromiso: new Compromiso(compromiso),
    modalidades,
    habilidades,
    colectivoId: colectivo.id,
  });

  proyectosRepo.save(proyecto);

  colectivo.cargarProyecto(proyecto);
  colectivoService.guardar(colectivo);

  return proyecto;
};

export const finalizarProyecto = (id) => {
  const proyecto = obtenerProyecto(id);

  if (proyecto.estaFinalizado()) {
    throw new ProyectoFinalizadoError(id, `El proyecto con el id ${id} ya está finalizado`);
  }

  proyecto.finalizar();
  return proyectosRepo.save(proyecto);
};

export const guardar = (proyecto) => proyectosRepo.save(proyecto);
