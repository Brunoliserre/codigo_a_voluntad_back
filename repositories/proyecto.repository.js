import { Proyecto } from "../domain/proyecto.js";

let proyectos = [];
let nextId = 1;

export const findAll = () => [...proyectos];
export const findById = (id) => proyectos.find((p) => p.id === id) ?? null;
export const save = (data) => {
  const proyecto = new Proyecto({ id: nextId++, ...data });
  proyectos.push(proyecto);
  return proyecto;
};
export const _reset = () => { proyectos = []; nextId = 1; };