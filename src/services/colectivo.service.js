import * as colectivosRepo from '../repositories/colectivo.repository.js';
import { Colectivo } from '../domain/colectivo/colectivo.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { DatosInvalidosError } from '../errors/DatosInvalidosError.js';
import * as geoSnapshot from '../clients/geo.snapshot.js';
import { aUbicacion } from '../clients/mappers/ubicacion.mappers.js';

export const listarColectivos = async () => colectivosRepo.findAll();

export const obtenerColectivo = async (id) => {
  const colectivo = await colectivosRepo.findById(id);
  if (!colectivo) throw new NotFoundError(`No existe el colectivo con el id ${id}`);
  return colectivo;
};

export const crearColectivo = async ({ localidadId, nombre, descripcion, tipoColectivo }) => {
  const ubicacion = localidadId ? await resolverUbicacion(localidadId) : null;

  const colectivo = new Colectivo({ nombre, descripcion, ubicacion, tipoColectivo });
  return colectivosRepo.save(colectivo);
};

const resolverUbicacion = async (localidadId) => {
  const location = await geoSnapshot.obtenerLocalidad(localidadId);
  if (!location) throw new DatosInvalidosError(`No existe la localidad ${localidadId}`);
  return aUbicacion(location);
};

export const guardar = async (colectivo) => colectivosRepo.save(colectivo);
