let habilidades = [];
let nextId = 1;

export const findAll = async () => [...habilidades];

export const findById = async (id) => habilidades.find((h) => h.id === id) ?? null;

export const findByIds = async (ids) => habilidades.filter((h) => ids.includes(h.id));

export const findByCodigo = async (codigo) => habilidades.find((h) => h.codigo === codigo) ?? null;

export const save = async (habilidad) => {
  if (habilidad.id === null) {
    habilidad.asignarId(nextId++);
    habilidades.push(habilidad);
  }
  return habilidad;
};

export const cargarDatosIniciales = (datosIniciales) => {
  habilidades = [...datosIniciales];
  nextId = Math.max(0, ...habilidades.map((h) => h.id)) + 1;
};

export const _reset = () => {
  habilidades = [];
  nextId = 1;
};