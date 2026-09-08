import * as habilidadesRepo from "../repositories/habilidad.repository.js";

export const listarHabilidades = () => habilidadesRepo.findAll();

export const obtenerHabilidad = (id) => {
  const habilidad = habilidadesRepo.findById(Number(id));
  if (!habilidad) throw new Error("Habilidad no encontrada");
  return habilidad;
};

export const crearHabilidad = ({ titulo, descripcion }) => {
  if (!titulo || !descripcion) {
    throw new Error("titulo y descripcion son requeridos");
  }
  const codigo = titulo.toLowerCase().replace(/\s+/g, "_");
  return habilidadesRepo.save({ titulo, codigo, descripcion });
};