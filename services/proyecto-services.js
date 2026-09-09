import * as proyectosRepo from "../repositories/proyecto.repository.js";
import * as colectivosRepo from "../repositories/colectivo.repository.js";
import * as habilidadesRepo from "../repositories/habilidad.repository.js";
import * as colaboradorasRepo from "../repositories/colaboradora.repository.js";
import { NotFoundError } from "../errors/NotFoundError.js";
import { Compromiso } from "../domain/compromiso.js";

export const listarProyectos = () => proyectosRepo.findAll();

export const obtenerProyecto = (id) => {
  const proyecto = proyectosRepo.findById(Number(id));
  //if (!proyecto) throw new Error("Proyecto no encontrado");
  if(!proyecto) throw new NotFoundError(`No existe el proyecto ${id}`,'PROYECTO_NOT_FOUND')
  return proyecto;
};

export const crearProyecto = ({ titulo, descripcion, compromiso, modalidades, habilidadIds = [], colectivoId }) => {
  if (!titulo || !descripcion || !compromiso || !modalidades || !colectivoId) {
    throw new Error("titulo, descripcion, compromiso, modalidades y colectivoId son requeridos");
  }
  const colectivo = colectivosRepo.findById(Number(colectivoId));
  if (!colectivo) throw new Error("Colectivo no encontrado");

  const habilidades = habilidadesRepo.findByIds(habilidadIds.map(Number));
  const proyecto = proyectosRepo.save({
    titulo,
    descripcion,
    compromiso: new Compromiso(compromiso),
    modalidades,
    habilidades,
    colectivoId: colectivo.id,
  });
  colectivo.cargarProyecto(proyecto);
  return proyecto;
};

export const finalizarProyecto = (id) => {
  const proyecto = proyectosRepo.findById(Number(id));
  if (!proyecto) throw new Error("Proyecto no encontrado");
  proyecto.finalizarProyecto();
  return proyecto;
};

export const anotarColaboradora = (proyectoId, colaboradoraId) => {
  const proyecto = proyectosRepo.findById(Number(proyectoId));
  if (!proyecto) throw new Error("Proyecto no encontrado");
  const colaboradora = colaboradorasRepo.findById(Number(colaboradoraId));
  if (!colaboradora) throw new Error("Colaboradora no encontrada");
  return colaboradora.anotarseProyecto(proyecto);
};