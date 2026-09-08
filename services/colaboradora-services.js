import * as colaboradorasRepo from "../repositories/colaboradora.repository.js";
import * as habilidadesRepo from "../repositories/habilidad.repository.js";

export const listarColaboradoras = () => colaboradorasRepo.findAll();

export const obtenerColaboradora = (id) => {
  const colaboradora = colaboradorasRepo.findById(Number(id));
  if (!colaboradora) throw new Error("Colaboradora no encontrada");
  return colaboradora;
};

export const crearColaboradora = ({ nickname, datoContacto, habilidadIds = [], ...resto }) => {
  if (!nickname || !datoContacto) {
    throw new Error("nickname y datoContacto son requeridos");
  }
  const habilidades = habilidadesRepo.findByIds(habilidadIds.map(Number));
  return colaboradorasRepo.save({ ...resto, nickname, datoContacto, habilidades });
};