let proyectos = [];
let nextId = 1;

export const findAll = () => [...proyectos];

export const findById = (id) => proyectos.find((p) => p.id === id) ?? null;

export const save = (proyecto) => {
  if (proyecto.id === null) {
    proyecto.asignarId(nextId++);
    proyectos.push(proyecto);
  }
  return proyecto;
};

export const cargarDatosIniciales = (datosIniciales) => {
  proyectos = [...datosIniciales];
  nextId = proyectos.length + 1;
};

export const _reset = () => {
  proyectos = [];
  nextId = 1;
};
