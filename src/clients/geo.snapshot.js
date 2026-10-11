import * as geo from './geo.client.js';

const localidades = new Map();

export const obtenerLocalidad = async (id) => {
  if (!localidades.has(id)) {
    const location = await geo.obtenerLocalidad(id);
    if (!location) return null;

    localidades.set(id, location);
  }

  return localidades.get(id);
};

// Solo para los tests: el módulo es un singleton y el estado se filtra entre ellos.
export const _limpiar = () => localidades.clear();
