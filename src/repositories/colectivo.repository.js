let colectivos = [];
let nextId = 1;

export const findAll = async () => [...colectivos];

export const findById = async (id) => colectivos.find((c) => c.id === id) ?? null;

export const save = async (colectivo) => {
  if (colectivo.id === null) {
    colectivo.asignarId(nextId++);
    colectivos.push(colectivo);
  }
  return colectivo;
};

export const cargarDatosIniciales = (datosIniciales) => {
  colectivos = [...datosIniciales];
  nextId = Math.max(0, ...colectivos.map((c) => c.id)) + 1;
};

export const _reset = () => {
  colectivos = [];
  nextId = 1;
};