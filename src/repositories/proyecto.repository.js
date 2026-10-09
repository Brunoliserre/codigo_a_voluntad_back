let proyectos = [];
let nextId = 1;

export const findAll = async () => [...proyectos];

export const findById = async (id) => proyectos.find((p) => p.id === id) ?? null;

export const save = async (proyecto) => {
  if (proyecto.id === null) {
    proyecto.asignarId(nextId++);
    proyectos.push(proyecto);
  }
  return proyecto;
};

export const cargarDatosIniciales = (datosIniciales) => {
  proyectos = [...datosIniciales];
  nextId = Math.max(0, ...proyectos.map((p) => p.id)) + 1;
};

export const _reset = () => {
  proyectos = [];
  nextId = 1;
};