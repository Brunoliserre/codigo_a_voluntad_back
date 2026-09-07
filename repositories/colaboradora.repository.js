import { Colaboradora } from "../domain/colaboradora.js";

let colaboradoras = [];
let nextId = 1;

export const findAll = () => [...colaboradoras];
export const findById = (id) => colaboradoras.find((c) => c.id === id) ?? null;
export const save = (data) => {
  const colaboradora = new Colaboradora({ id: nextId++, ...data });
  colaboradoras.push(colaboradora);
  return colaboradora;
};
export const _reset = () => { colaboradoras = []; nextId = 1; };