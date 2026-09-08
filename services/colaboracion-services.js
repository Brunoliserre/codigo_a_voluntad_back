import * as colaboracionesRepo from "../repositories/colaboracion.repository.js";
import * as proyectosRepo from "../repositories/proyecto.repository.js";
import * as colaboradorasRepo from "../repositories/colaboradora.repository.js";

export const listarColaboraciones = () => colaboracionesRepo.findAll();

export const obtenerColaboracion = (id) => {
  const colaboracion = colaboracionesRepo.findById(Number(id));
  if (!colaboracion) {
    throw new Error("Colaboración no encontrada");
  }
  return colaboracion;
};

export const crearColaboracion = ({ proyectoId, colaboradoraId }) => {
  if (!proyectoId || !colaboradoraId) {
    throw new Error("proyectoId y colaboradoraId son requeridos");
  }

  const proyecto = proyectosRepo.findById(Number(proyectoId));
  if (!proyecto) {
    throw new Error("Proyecto no encontrado");
  }

  const colaboradora = colaboradorasRepo.findById(Number(colaboradoraId));
  if (!colaboradora) {
    throw new Error("Colaboradora no encontrada");
  }

  const nuevaColaboracion = colaboradora.anotarseProyecto(proyecto);

  return colaboracionesRepo.save(nuevaColaboracion);
};