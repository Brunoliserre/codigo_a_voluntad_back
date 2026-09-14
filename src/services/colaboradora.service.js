import * as colaboradorasRepo from '../repositories/colaboradora.repository.js';
import * as habilidadService from './habilidad.service.js';
import { Colaboradora } from '../domain/colaboradora/colaboradora.js';
import { Pronombre } from '../domain/colaboradora/pronombre.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { DatosInvalidosError } from '../errors/DatosInvalidosError.js';

export const listarColaboradoras = () => colaboradorasRepo.findAll();

export const obtenerColaboradora = (id) => {
  const colaboradora = colaboradorasRepo.findById(id);
  if (!colaboradora)
    throw new NotFoundError(`No existe la colaboradora con el id ${id}`, 'COLABORADORA_NOT_FOUND');
  return colaboradora;
};

export const crearColaboradora = ({ habilidadIds = [], pronombres = [], ...datos }) => {
  if (!datos.nickname || (!datos.apellido && !datos.nombre)) {
    throw new DatosInvalidosError('Se requiere al menos un nickname o un nombre y apellido');
  }
  if (!datos.datoContacto) {
    throw new DatosInvalidosError('El dato de contacto es requerido');
  }

  const habilidades = habilidadService.obtenerPorIds(habilidadIds);

  const colaboradora = new Colaboradora({
    ...datos,
    habilidades,
    pronombres: pronombres.map((p) => new Pronombre(p)),
  });

  return colaboradorasRepo.save(colaboradora);
};

export const guardar = (colaboradora) => colaboradorasRepo.save(colaboradora);
