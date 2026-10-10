import * as colaboradorasRepo from '../repositories/colaboradora.repository.js';
import * as habilidadService from './habilidad.service.js';
import * as proyectoService from './proyecto.service.js';
import { Colaboradora } from '../domain/colaboradora/colaboradora.js';
import { Pronombre } from '../domain/colaboradora/pronombre.js';
import { NotFoundError } from '../errors/NotFoundError.js';

export const listarColaboradoras = async () => colaboradorasRepo.findAll();

export const obtenerColaboradora = async (id) => {
  const colaboradora = await colaboradorasRepo.findById(id);
  if (!colaboradora) throw new NotFoundError(`No existe la colaboradora con el id ${id}`);
  return colaboradora;
};

export const crearColaboradora = async ({ habilidadIds = [], pronombres = [], ...datos }) => {
  const habilidades = await habilidadService.obtenerPorIds(habilidadIds);

  const colaboradora = new Colaboradora({
    ...datos,
    habilidades,
    pronombres: pronombres.map((p) => new Pronombre(p)),
  });

  return colaboradorasRepo.save(colaboradora);
};

export const buscarPotencialesParaPerfil = async (proyectoId, perfilId) => {
  const perfil = await proyectoService.obtenerPerfil(proyectoId, perfilId);
  const colaboradoras = await colaboradorasRepo.findAll();

  return colaboradoras.filter((c) => perfil.esCubiertoPor(c));
};

export const guardar = async (colaboradora) => colaboradorasRepo.save(colaboradora);