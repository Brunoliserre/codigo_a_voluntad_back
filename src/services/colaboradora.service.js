import * as colaboradorasRepo from '../repositories/colaboradora.repository.js';
import * as habilidadService from './habilidad.service.js';
import * as proyectoService from './proyecto.service.js';
import { Colaboradora } from '../domain/colaboradora/colaboradora.js';
import { Pronombre } from '../domain/colaboradora/pronombre.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { ConsentimientoInconsistenteError } from '../errors/ConsentimientoInconsistenteError.js';
import { SinMediosDeContactoError } from '../errors/SinMediosDeContactoError.js';
import { MedioPreferidoNoRegistradoError } from '../errors/MedioPreferidoNoRegistradoError.js';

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

// Aplica los cambios en memoria y valida el estado resultante, no el body suelto. Si algo falla,
// se lanza antes del save y la colaboradora guardada no cambia.
export const actualizarPreferencias = async (
  id,
  { aceptaMensajesInternos, aceptaNotificacionesExternas, medioPreferido }
) => {
  const colaboradora = await obtenerColaboradora(id);

  if (aceptaMensajesInternos !== undefined) {
    colaboradora.cambiarPreferenciaDeMensajes(aceptaMensajesInternos);
  }
  if (aceptaNotificacionesExternas !== undefined) {
    colaboradora.cambiarPreferenciaDeNotificacionesExternas(aceptaNotificacionesExternas);
  }
  if (medioPreferido !== undefined) {
    colaboradora.cambiarMedioPreferido(medioPreferido);
  }

  if (!colaboradora.consentimientoExternoCoherente()) {
    throw new ConsentimientoInconsistenteError(colaboradora.id);
  }

  if (colaboradora.puedeRecibirNotificacionesExternas() && !colaboradora.tieneMediosDeContacto()) {
    throw new SinMediosDeContactoError(colaboradora.id);
  }

  if (colaboradora.medioPreferido && !colaboradora.tieneMedioDeTipo(colaboradora.medioPreferido)) {
    throw new MedioPreferidoNoRegistradoError(colaboradora.id, colaboradora.medioPreferido);
  }

  return colaboradorasRepo.save(colaboradora);
};

export const buscarPotencialesParaPerfil = async (proyectoId, perfilId) => {
  const perfil = await proyectoService.obtenerPerfil(proyectoId, perfilId);
  const colaboradoras = await colaboradorasRepo.findAll();

  return colaboradoras.filter((c) => perfil.esCubiertoPor(c));
};

export const guardar = async (colaboradora) => colaboradorasRepo.save(colaboradora);
