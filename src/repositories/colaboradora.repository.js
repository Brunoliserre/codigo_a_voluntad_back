let colaboradoras = [];
let nextId = 1;

export const findAll = () => [...colaboradoras];

export const findById = (id) => colaboradoras.find((c) => c.id === id) ?? null;

export const save = (colaboradora) => {
  if (colaboradora.id === null) {
    colaboradora.asignarId(nextId++);
    colaboradoras.push(colaboradora);
  }
  return colaboradora;
};

export const cargarDatosIniciales = (datosIniciales) => {
  colaboradoras = [...datosIniciales];
  nextId = colaboradoras.length + 1;
};

export const _reset = () => { colaboradoras = []; nextId = 1; };