import { serialize, deserialize } from 'node:v8';
import * as geo from './geo.client.js';
import * as snapshotRepo from '../repositories/geoSnapshot.repository.js';
import { SnapshotNoDisponibleError } from '../errors/SnapshotNoDisponibleError.js';

let localidades = null;

export const cargar = async () => {
  const doc = await snapshotRepo.obtener();
  if (!doc) return null;
  localidades = deserialize(doc.datos);
  return { cantidad: localidades.size, tomadoEn: doc.tomadoEn };
};

export const obtenerLocalidad = (id) => {
  if (!localidades) {
    throw new SnapshotNoDisponibleError(
      'El snapshot de Geo no está cargado. Ejecutá: npm run snapshot'
    );
  }
  return localidades.get(String(id)) ?? null;
};

// --- Toma: el único punto que llama a Geo ---

export const tomar = async () => {
  const arbol = await geo.arbolDeProvincias();
  const mapa = aplanar(arbol);
  if (mapa.size === 0) {
    throw new Error('El árbol de Geo vino vacío: no se guarda un snapshot inútil');
  }
  const doc = await snapshotRepo.guardar({
    datos: serialize(mapa),
    cantidadLocalidades: mapa.size,
    tomadoEn: new Date(),
  });
  localidades = mapa;
  return { cantidad: doc.cantidadLocalidades, tomadoEn: doc.tomadoEn };
};

// --- VERIFICAR contra la forma real de /provinces-tree ---

const aplanar = (arbol) => {
  const mapa = new Map();
  for (const provincia of arbol) {
    const datosProvincia = { id: provincia.id, nombre: provincia.nombre };

    for (const municipio of provincia.municipios ?? []) {
      for (const localidad of municipio.localidades ?? []) {
        mapa.set(String(localidad.id), {
          id: localidad.id,
          nombre: localidad.nombre,
          provincia: datosProvincia,
          municipio: { id: municipio.id, nombre: municipio.nombre },
        });
      }
    }

    for (const localidad of provincia.localidades ?? []) {
      mapa.set(String(localidad.id), {
        id: localidad.id,
        nombre: localidad.nombre,
        provincia: datosProvincia,
        municipio: null,
      });
    }
  }
  return mapa;
};

export const _cargarDesde = (mapa) => { localidades = mapa; };
export const _limpiar = () => { localidades = null; };