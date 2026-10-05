let colaboradoras = [];
let nextId = 1;

export const findAll = async () => [...colaboradoras];

export const findById = async (id) => colaboradoras.find((c) => c.id === id) ?? null;

export const save = async (colaboradora) => {
  if (colaboradora.id === null) {
    colaboradora.asignarId(nextId++);
    colaboradoras.push(colaboradora);
  }
  return colaboradora;
};

export const cargarDatosIniciales = (datosIniciales) => {
  colaboradoras = [...datosIniciales];
  nextId = Math.max(0, ...colaboradoras.map((c) => c.id)) + 1;
};

export const _reset = () => {
  colaboradoras = [];
  nextId = 1;
};