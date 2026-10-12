import { TipoMedioDeContacto } from '../domain/colaboradora/tipo-medio-de-contacto.js';
import { crearNotificadorSimulado } from './notificador-simulado.js';

const notificadores = Object.fromEntries(
  Object.values(TipoMedioDeContacto).map((tipo) => [tipo, crearNotificadorSimulado(tipo)])
);

export const notificadorPara = (tipo) => notificadores[tipo];
