// Las cifras de la portada: números que sirven para mostrar cuánto pasa en la plataforma.
// Solo cuentan, así que se piden a los repositorios (como hace proyecto.service con las colaboraciones)
// y no a los demás services, que traerían los documentos enteros.
import * as proyectosRepo from '../repositories/proyecto.repository.js';
import * as colectivosRepo from '../repositories/colectivo.repository.js';
import * as colaboradorasRepo from '../repositories/colaboradora.repository.js';
import * as colaboracionesRepo from '../repositories/colaboracion.repository.js';
import { Estado } from '../domain/proyecto/estado.js';

export const obtenerCifras = async () => {
  const [proyectosActivos, colectivos, colaboradoras, colaboraciones] = await Promise.all([
    proyectosRepo.count({ estado: Estado.ACTIVO }),
    colectivosRepo.count(),
    colaboradorasRepo.count(),
    colaboracionesRepo.contarParticipaciones(),
  ]);
  return { proyectosActivos, colectivos, colaboradoras, colaboraciones };
};
