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
  datoContacto: colaboradora.datoContacto,
  pronombres: colaboradora.pronombres.map((p) => ({
    pronombre: p.pronombre,
    otroPronombre: p.otroPronombre,
  })),
  habilidades: habilidadDTO.desdeLista(colaboradora.habilidades),
  colaboraciones: colaboradora.colaboraciones.map((c) => ({
    id: c.id,
    proyectoId: c.proyecto.id,
    proyectoTitulo: c.proyecto.titulo,
    fechaInicio: c.fechaInicio.toISOString(),
  })),
});

export const desdeLista = (colaboradoras) => colaboradoras.map(desde);
