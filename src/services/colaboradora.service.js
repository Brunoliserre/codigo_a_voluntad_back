import * as colaboradorasRepo from '../repositories/colaboradora.repository.js';
import * as habilidadService from './habilidad.service.js';
import { Colaboradora } from '../domain/colaboradora/colaboradora.js';
import { Pronombre } from '../domain/colaboradora/pronombre.js';
import { MedioDeContacto } from '../domain/colaboradora/medio-de-contacto.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { ConsentimientoInconsistenteError } from '../errors/ConsentimientoInconsistenteError.js';
import { SinMediosDeContactoError } from '../errors/SinMediosDeContactoError.js';
import { MedioPreferidoNoRegistradoError } from '../errors/MedioPreferidoNoRegistradoError.js';
import { SinIdentificacionError } from '../errors/SinIdentificacionError.js';

// Devuelve una página de resultados junto con el total, para que el cliente sepa cuántas páginas hay
export const listarColaboradoras = async ({ habilidades, pagina = 1, limite = 10 } = {}) => {
  const filtros = {};
  if (habilidades) {
    const encontradas = await habilidadService.obtenerPorCodigos(habilidades);
    filtros.habilidadIds = encontradas.map((h) => h.id);
  }

  const [resultados, total] = await Promise.all([
    colaboradorasRepo.findAll({ ...filtros, pagina, limite }),
    colaboradorasRepo.count(filtros),
  ]);
  return { resultados, pagina, limite, total };
};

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
export const actualizarColaboradora = async (
  id,
  {
    mediosDeContacto,
    pronombres,
    habilidadIds,
    aceptaMensajesInternos,
    aceptaNotificacionesExternas,
    medioPreferido,
    ...datosPersonales
  }
) => {
  const colaboradora = await obtenerColaboradora(id);

  colaboradora.cambiarDatosPersonales(datosPersonales);
  if (mediosDeContacto !== undefined) {
    colaboradora.reemplazarMediosDeContacto(mediosDeContacto.map((m) => new MedioDeContacto(m)));
  }
  if (pronombres !== undefined) {
    colaboradora.reemplazarPronombres(pronombres.map((p) => new Pronombre(p)));
  }
  if (habilidadIds !== undefined) {
    colaboradora.reemplazarHabilidades(await habilidadService.obtenerPorIds(habilidadIds));
  }

  if (aceptaMensajesInternos !== undefined) {
    colaboradora.cambiarPreferenciaDeMensajes(aceptaMensajesInternos);
  }
  if (aceptaNotificacionesExternas !== undefined) {
    colaboradora.cambiarPreferenciaDeNotificacionesExternas(aceptaNotificacionesExternas);
  }
  if (medioPreferido !== undefined) {
    colaboradora.cambiarMedioPreferido(medioPreferido);
  }

  if (!colaboradora.tieneIdentificacion()) {
    throw new SinIdentificacionError(colaboradora.id);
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

export const guardar = async (colaboradora) => colaboradorasRepo.save(colaboradora);
