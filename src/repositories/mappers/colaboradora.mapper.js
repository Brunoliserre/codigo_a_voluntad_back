import { Colaboradora } from '../../domain/colaboradora/colaboradora.js';
import { MedioDeContacto } from '../../domain/colaboradora/medio-de-contacto.js';
import { Pronombre } from '../../domain/colaboradora/pronombre.js';

export const aDocumento = (colaboradora) => ({
  id: colaboradora.id,
  nombre: colaboradora.nombre,
  apellido: colaboradora.apellido,
  nickname: colaboradora.nickname,
  cuentaGithub: colaboradora.cuentaGithub,
  cuentaGitlab: colaboradora.cuentaGitlab,
  presentacion: colaboradora.presentacion,
  aceptaMensajesInternos: colaboradora.aceptaMensajesInternos,
  aceptaNotificacionesExternas: colaboradora.aceptaNotificacionesExternas,
  medioPreferido: colaboradora.medioPreferido,
  mediosDeContacto: colaboradora.mediosDeContacto.map((m) => ({ tipo: m.tipo, valor: m.valor })),
  pronombres: colaboradora.pronombres.map((p) => ({
    pronombre: p.pronombre,
    otroPronombre: p.otroPronombre,
  })),
  habilidadIds: colaboradora.habilidades.map((h) => h.id),
});

export const aEntidad = (doc, habilidades = []) =>
  new Colaboradora({
    id: doc.id,
    nombre: doc.nombre,
    apellido: doc.apellido,
    nickname: doc.nickname,
    cuentaGithub: doc.cuentaGithub,
    cuentaGitlab: doc.cuentaGitlab,
    presentacion: doc.presentacion,
    aceptaMensajesInternos: doc.aceptaMensajesInternos,
    aceptaNotificacionesExternas: doc.aceptaNotificacionesExternas,
    medioPreferido: doc.medioPreferido,
    mediosDeContacto: doc.mediosDeContacto.map((m) => new MedioDeContacto(m)),
    pronombres: doc.pronombres.map((p) => new Pronombre(p)),
    habilidades,
  });
