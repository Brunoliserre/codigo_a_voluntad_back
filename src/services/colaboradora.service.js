import * as colaboradorasRepo from '../repositories/colaboradora.repository.js';
import * as colaboracionesRepo from '../repositories/colaboracion.repository.js';
import * as habilidadService from './habilidad.service.js';
import { Colaboradora } from '../domain/colaboradora/colaboradora.js';
import { Pronombre } from '../domain/colaboradora/pronombre.js';
import { MedioDeContacto } from '../domain/colaboradora/medio-de-contacto.js';
import { NotFoundError } from '../errors/NotFoundError.js';
import { ConsentimientoInconsistenteError } from '../errors/ConsentimientoInconsistenteError.js';
import { SinMediosDeContactoError } from '../errors/SinMediosDeContactoError.js';
import { MedioPreferidoNoRegistradoError } from '../errors/MedioPreferidoNoRegistradoError.js';
import { SinIdentificacionError } from '../errors/SinIdentificacionError.js';
import { SinPermisoError } from '../errors/SinPermisoError.js';
import { Rol } from '../domain/usuario/rol.js';

// El historial público de la persona: los proyectos en los que participa o participó. Las anónimas
// quedan afuera, porque mostrarlas acá diría quién las hizo. Ella las ve en GET .../postulaciones
const conColaboraciones = async (colaboradoras) => {
  if (colaboradoras.length === 0) return colaboradoras;
  const porId = new Map(colaboradoras.map((colaboradora) => [colaboradora.id, colaboradora]));
  const participaciones = await colaboracionesRepo.findParticipacionesDeColaboradoras([
    ...porId.keys(),
  ]);
  for (const colaboracion of participaciones) {
    if (colaboracion.figuraEnElPerfilDeLaColaboradora()) {
      porId.get(colaboracion.colaboradora.id).cargarColaboracion(colaboracion);
    }
  }
  return colaboradoras;
};

// Devuelve una página de resultados junto con el total, para que el cliente sepa cuántas páginas hay
export const listarColaboradoras = async ({
  q,
  habilidades,
  aceptaMensajes,
  pagina = 1,
  limite = 10,
  orden,
} = {}) => {
  const filtros = { q, aceptaMensajes };
  if (habilidades) {
    const encontradas = await habilidadService.obtenerPorCodigos(habilidades);
    filtros.habilidadIds = encontradas.map((h) => h.id);
  }

  const [resultados, total] = await Promise.all([
    colaboradorasRepo.findAll({ ...filtros, pagina, limite, orden }),
    colaboradorasRepo.count(filtros),
  ]);
  return { resultados: await conColaboraciones(resultados), pagina, limite, total };
};

export const obtenerColaboradora = async (id) => {
  const colaboradora = await colaboradorasRepo.findById(id);
  if (!colaboradora) throw new NotFoundError(`No existe la colaboradora con el id ${id}`);
  return colaboradora;
};

// obtenerColaboradora lo usan también las operaciones internas (postular, mensajes), que no necesitan
// el historial: se carga solo para mostrar el perfil
export const obtenerColaboradoraConColaboraciones = async (id) => {
  const [colaboradora] = await conColaboraciones([await obtenerColaboradora(id)]);
  return colaboradora;
};

// --- Contacto ---

// usuario es el de la sesión (req.usuario, un objeto plano). Ve el contacto la propia colaboradora,
// o el colectivo dueño de un proyecto en el que ella tiene una colaboración ACEPTADA: con la
// postulación pendiente todavía no, y después de la baja ya no (Colaboracion#daAccesoAlContactoA)
const puedeVerElContacto = async (colaboradora, { rol, colaboradoraId, colectivoId }) => {
  if (rol === Rol.COLABORADORA) return colaboradoraId === colaboradora.id;
  if (rol === Rol.COLECTIVO) {
    const colaboraciones = await colaboracionesRepo.findByColaboradora(colaboradora.id);
    return colaboraciones.some((colaboracion) => colaboracion.daAccesoAlContactoA(colectivoId));
  }
  return false;
};

// Primero que exista (404: los perfiles son públicos, no hay nada que esconder) y después el acceso
// (403). Otra colaboradora, un colectivo sin acceso o un admin reciben 403
export const obtenerContacto = async (id, usuario) => {
  const colaboradora = await obtenerColaboradora(id);
  if (!(await puedeVerElContacto(colaboradora, usuario))) {
    throw new SinPermisoError('No tenés acceso a los datos de contacto de esta colaboradora');
  }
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

  await colaboradorasRepo.save(colaboradora);
  const [actualizada] = await conColaboraciones([colaboradora]);
  return actualizada;
};

// Solo para deshacer un alta que quedó a medias (registro sin cuenta). No es una baja de la plataforma
export const eliminarColaboradora = (id) => colaboradorasRepo.deleteById(id);

export const guardar = async (colaboradora) => colaboradorasRepo.save(colaboradora);
