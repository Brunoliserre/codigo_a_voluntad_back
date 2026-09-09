import { Habilidad } from "../domain/habilidad.js";

let habilidades = [];
let nextId = 1;

export const findAll = () => [...habilidades];

export const findById = (id) => habilidades.find((h) => h.id === id) ?? null;

export const findByIds = (ids) => habilidades.filter((h) => ids.includes(h.id));

export const save = (habilidad) => {
  if (habilidad.id === null) {
    habilidad.id = nextId++;
    habilidades.push(habilidad);
  }
  return habilidad;
};

export const _reset = () => { habilidades = []; nextId = 1; };