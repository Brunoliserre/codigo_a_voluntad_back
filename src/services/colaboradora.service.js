import * as colaboradorasRepo from '../repositories/colaboradora.repository.js';
import * as habilidadService from './habilidad.service.js';
import { Colaboradora } from '../domain/colaboradora/colaboradora.js';
import { Pronombre } from '../domain/colaboradora/pronombre.js';
import { NotFoundError } from '../errors/NotFoundError.js';

export const listarColaboradoras = () => colaboradorasRepo.findAll();

export const obtenerColaboradora = (id) =>
  colaboradorasRepo.findById(id).then((colaboradora) => {
    if (!colaboradora) throw new NotFoundError(`No existe la colaboradora con el id ${id}`);
    return colaboradora;
  });

export const crearColaboradora = ({ habilidadIds = [], pronombres = [], ...datos }) =>
  habilidadService.obtenerPorIds(habilidadIds).then((habilidades) => {
    const colaboradora = new Colaboradora({
      ...datos,
      habilidades,
      pronombres: pronombres.map((p) => new Pronombre(p)),
    });

    return colaboradorasRepo.save(colaboradora);
  });

export const guardar = (colaboradora) => colaboradorasRepo.save(colaboradora);
