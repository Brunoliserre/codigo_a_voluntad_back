let colaboraciones = [];
let nextId = 1;

export const findAll = async () => [...colaboraciones];

export const findById = async (id) => colaboraciones.find((c) => c.id === id) ?? null;

export const findByProyectoId = async (proyectoId) =>
  colaboraciones.filter((c) => c.proyecto.id === proyectoId);

export const findByColaboradoraId = async (colaboradoraId) =>
  colaboraciones.filter((c) => c.colaboradora.id === colaboradoraId);

export const save = async (colaboracion) => {
  if (colaboracion.id === null) {
    colaboracion.asignarId(nextId++);
    colaboraciones.push(colaboracion);
  }
  return colaboracion;
};

export const _reset = () => {
  colaboraciones = [];
  nextId = 1;
};