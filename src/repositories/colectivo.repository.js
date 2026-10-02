let colectivos = [];
let nextId = 1;

export const findAll = () => Promise.resolve([...colectivos]);

export const findById = (id) => Promise.resolve(colectivos.find((c) => c.id === id) ?? null);

export const save = (colectivo) => {
  if (colectivo.id === null) {
    colectivo.asignarId(nextId++);
    colectivos.push(colectivo);
  }
  return Promise.resolve(colectivo);
};

export const cargarDatosIniciales = (datosIniciales) => {
  colectivos = [...datosIniciales];
  nextId = colectivos.length + 1;
};

export const _reset = () => {
  colectivos = [];
  nextId = 1;
};
