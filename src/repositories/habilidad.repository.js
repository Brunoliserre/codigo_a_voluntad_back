let habilidades = [];
let nextId = 1;

export const findAll = () => Promise.resolve([...habilidades]);

export const findById = (id) => Promise.resolve(habilidades.find((h) => h.id === id) ?? null);

export const findByIds = (ids) => Promise.resolve(habilidades.filter((h) => ids.includes(h.id)));

export const save = (habilidad) => {
  if (habilidad.id === null) {
    habilidad.asignarId(nextId++);
    habilidades.push(habilidad);
  }
  return Promise.resolve(habilidad);
};

export const cargarDatosIniciales = (datosIniciales) => {
  habilidades = [...datosIniciales];
  nextId = habilidades.length + 1;
};

export const findByCodigo = (codigo) =>
  Promise.resolve(habilidades.find((h) => h.codigo === codigo) ?? null);

export const _reset = () => {
  habilidades = [];
  nextId = 1;
};
