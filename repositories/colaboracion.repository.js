import { Colaboracion } from "../colaboracion.js";

let colaboraciones = [];
let nextId = 1;

export const findAll = () => [...colaboraciones];

export const findById = (id) => colaboraciones.find((c) => c.id === id) ?? null;

export const findByProyectoId = (proyectoId) =>
  colaboraciones.filter((c) => c.proyecto.id === proyectoId);

export const findByColaboradoraId = (colaboradoraId) =>
  colaboraciones.filter((c) => c.colaboradora.id === colaboradoraId);

export const save = (colaboracion) => {
  if (colaboracion.id === null) {
    colaboracion.id = nextId++;
    colaboraciones.push(colaboracion);
  }
  return colaboracion;
};

export const _reset = () => { colaboraciones = []; nextId = 1;
};