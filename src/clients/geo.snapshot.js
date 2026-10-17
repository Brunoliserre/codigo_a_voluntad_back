import { serialize, deserialize } from 'node:v8';
import * as geo from './geo.client.js';
import * as snapshotRepo from '../repositories/geoSnapshot.repository.js';
import { SnapshotNoDisponibleError } from '../errors/SnapshotNoDisponibleError.js';
import { SnapshotInvalidoError } from '../errors/SnapshotInvalidoError.js';

let localidades = null;

export const cargar = async () => {
  const doc = await snapshotRepo.obtener();
  if (!doc) return null;
  localidades = deserialize(doc.datos);
  return { cantidad: localidades.size, tomadoEn: doc.tomadoEn };
};

export const obtenerLocalidad = (id) => {
  if (!localidades) {
    throw new SnapshotNoDisponibleError();
  }
  return localidades.get(String(id)) ?? null;
};

export const tomar = async () => {
  const arbol = await geo.arbolDeProvincias();
  const mapa = aplanar(arbol);
  if (mapa.size === 0) throw new SnapshotInvalidoError();

  const doc = await snapshotRepo.guardar({
    datos: serialize(mapa),
    tomadoEn: new Date(),
  });
  localidades = mapa;
  return { cantidad: mapa.size, tomadoEn: doc.tomadoEn };
};

const aplanar = (arbol) => {
  const mapa = new Map();
  for (const provincia of arbol) {
    for (const location of provincia.locations ?? []) {
      mapa.set(String(location.id), {
        id: location.id,
        nombre: location.nombre,
        provincia: location.provincia,
        municipio: location.municipio ?? null,
      });
    }
  }
  return mapa;
};

export const _cargarDesde = (mapa) => {
  localidades = mapa;
};
export const _limpiar = () => {
  localidades = null;
};
