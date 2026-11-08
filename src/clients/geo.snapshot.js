import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SnapshotNoDisponibleError } from '../errors/SnapshotNoDisponibleError.js';

// Las localidades viven en memoria. El archivo es solo un respaldo para poder arrancar si Geo está
// caído: nunca se lee mientras se sirve un request.
let localidades = null;
let tomadoEn = null;

const archivo = () => process.env.GEO_SNAPSHOT_ARCHIVO ?? 'data/geo-snapshot.json';

export const estado = () => (localidades ? { cantidad: localidades.size, tomadoEn } : null);

export const guardar = async (mapa, fecha = new Date()) => {
  localidades = mapa;
  tomadoEn = fecha;

  // Se escribe a un temporal y se renombra para no dejar un respaldo a medio escribir
  try {
    const destino = archivo();
    const temporal = `${destino}.tmp`;
    await mkdir(path.dirname(destino), { recursive: true });
    await writeFile(
      temporal,
      JSON.stringify({ tomadoEn: fecha.toISOString(), localidades: [...mapa.values()] })
    );
    await rename(temporal, destino);
  } catch (error) {
    console.warn(`No se pudo guardar el respaldo del snapshot de Geo: ${error.message}`);
  }
};

export const cargarRespaldo = async () => {
  try {
    const respaldo = JSON.parse(await readFile(archivo(), 'utf8'));
    localidades = new Map(
      respaldo.localidades.map((localidad) => [String(localidad.id), localidad])
    );
    tomadoEn = new Date(respaldo.tomadoEn);
    return estado();
  } catch (error) {
    if (error.code !== 'ENOENT') {
      console.warn(`No se pudo leer el respaldo del snapshot de Geo: ${error.message}`);
    }
    return null;
  }
};

export const obtenerLocalidad = (id) => {
  if (!localidades) throw new SnapshotNoDisponibleError();
  return localidades.get(String(id)) ?? null;
};

// Todas las localidades del snapshot: de acá salen los listados de provincias y localidades
export const listarLocalidades = () => {
  if (!localidades) throw new SnapshotNoDisponibleError();
  return [...localidades.values()];
};
