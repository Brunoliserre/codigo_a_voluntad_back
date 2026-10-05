let colaboraciones = [];
let nextId = 1;

export const findAll = () => Promise.resolve([...colaboraciones]);

export const findById = (id) => Promise.resolve(colaboraciones.find((c) => c.id === id) ?? null);

export const findByProyectoId = (proyectoId) =>
  Promise.resolve(colaboraciones.filter((c) => c.proyecto.id === proyectoId));

export const findByColaboradoraId = (colaboradoraId) =>
  Promise.resolve(colaboraciones.filter((c) => c.colaboradora.id === colaboradoraId));

export const save = (colaboracion) => {
  if (colaboracion.id === null) {
    colaboracion.asignarId(nextId++);
    colaboraciones.push(colaboracion);
  }
  return Promise.resolve(colaboracion);
};

export const _reset = () => {
  colaboraciones = [];
  nextId = 1;
};
