import * as colectivosRepo from "../repositories/colectivo.repository.js";

export const listarColectivos = () => colectivosRepo.findAll();

export const obtenerColectivo = (id) => {
  const colectivo = colectivosRepo.findById(Number(id));
  if (!colectivo) throw new Error("Colectivo no encontrado");
  return colectivo;
};

export const crearColectivo = ({ nombre, descripcion, ubicacion, tipoColectivo }) => {
  if (!nombre || !descripcion || !tipoColectivo) {
    throw new Error("nombre, descripcion y tipoColectivo son requeridos");
  }
  return colectivosRepo.save({ nombre, descripcion, ubicacion, tipoColectivo });
};