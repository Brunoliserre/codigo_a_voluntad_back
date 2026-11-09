import * as habilidadDTO from './habilidad.dto.js';

export const desde = (colaboradora) => ({
  id: colaboradora.id,
  nombre: colaboradora.nombre,
  apellido: colaboradora.apellido,
  nickname: colaboradora.nickname,
  nombreVisible: colaboradora.nombreVisible,
  cuentaGithub: colaboradora.cuentaGithub,
  cuentaGitlab: colaboradora.cuentaGitlab,
  presentacion: colaboradora.presentacion,
  aceptaMensajesInternos: colaboradora.aceptaMensajesInternos,
  aceptaNotificacionesExternas: colaboradora.aceptaNotificacionesExternas,
  medioPreferido: colaboradora.medioPreferido,
  // Solo el tipo: el valor del contacto es privado. El tipo alcanza para saber qué
  // medioPreferido se puede elegir
  mediosDeContacto: colaboradora.mediosDeContacto.map((m) => ({ tipo: m.tipo })),
  pronombres: colaboradora.pronombres.map((p) => ({
    pronombre: p.pronombre,
    otroPronombre: p.otroPronombre,
  })),
  habilidades: habilidadDTO.desdeLista(colaboradora.habilidades),
  // Su historial público: proyectos en los que participa (ACEPTADA) o participó (FINALIZADA). Las
  // anónimas no llegan hasta acá
  colaboraciones: colaboradora.colaboraciones.map((c) => ({
    id: c.id,
    estado: c.estado,
    proyectoId: c.proyecto.id,
    proyectoTitulo: c.proyecto.titulo,
    perfilDescripcion: c.perfil?.descripcion ?? null,
    fechaInicio: c.fechaInicio?.toISOString() ?? null,
    fechaFin: c.fechaFin?.toISOString() ?? null,
  })),
});

export const desdeLista = (colaboradoras) => colaboradoras.map(desde);

// El único lugar donde sale el valor de cada medio: solo llega a quien tiene acceso al contacto
// (colaboradoraService.obtenerContacto)
export const desdeContacto = (colaboradora) => ({
  colaboradoraId: colaboradora.id,
  nombreVisible: colaboradora.nombreVisible,
  medioPreferido: colaboradora.medioPreferido,
  mediosDeContacto: colaboradora.mediosDeContacto.map((m) => ({ tipo: m.tipo, valor: m.valor })),
});
