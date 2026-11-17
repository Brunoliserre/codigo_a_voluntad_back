import * as colaboradoraService from '../services/colaboradora.service.js';

export const seedColaboradoras = async ({ react, node, python }) => {
  // Acepta mensajes internos y notificaciones externas, con WhatsApp como medio preferido
  const devAnonima = await colaboradoraService.crearColaboradora({
    nickname: 'devAnonima',
    presentacion: 'Frontend con ganas de colaborar',
    mediosDeContacto: [
      { tipo: 'EMAIL', valor: 'dev@mail.com' },
      { tipo: 'WHATSAPP', valor: '+5491155550101' },
    ],
    aceptaMensajesInternos: true,
    aceptaNotificacionesExternas: true,
    medioPreferido: 'WHATSAPP',
    habilidadIds: [react.id],
  });

  // No acepta nada: sirve para mostrar el rechazo 422 al enviarle un mensaje
  const devSinMatch = await colaboradoraService.crearColaboradora({
    nombre: 'Ana',
    apellido: 'Pérez',
    presentacion: 'Backend con ganas de colaborar',
    pronombres: [{ pronombre: 'ELLA' }],
    mediosDeContacto: [
      { tipo: 'EMAIL', valor: 'ana@mail.com' },
      { tipo: 'WHATSAPP', valor: '+5491123324212' },
    ],
    habilidadIds: [python.id],
  });

  // Acepta mensajes internos pero no notificaciones externas: no hay réplica por otro medio
  const devSoloInterna = await colaboradoraService.crearColaboradora({
    nickname: 'devSoloInterna',
    presentacion: 'Backend, prefiere que la contacten solo dentro de la plataforma',
    mediosDeContacto: [{ tipo: 'EMAIL', valor: 'solointerna@mail.com' }],
    aceptaMensajesInternos: true,
    habilidadIds: [node.id],
  });

  // Lucía y Martín tienen dos habilidades para poder postularse en los dos proyectos activos: la
  // seed de colaboraciones los usa para mostrar estados que las otras no cubren
  const lucia = await colaboradoraService.crearColaboradora({
    nombre: 'Lucía',
    apellido: 'Gómez',
    presentacion: 'Fullstack, con experiencia en sistemas para organizaciones sociales',
    pronombres: [{ pronombre: 'ELLA' }],
    mediosDeContacto: [{ tipo: 'EMAIL', valor: 'lucia.gomez@mail.com' }],
    aceptaMensajesInternos: true,
    habilidadIds: [react.id, node.id],
  });

  const martin = await colaboradoraService.crearColaboradora({
    nombre: 'Martín',
    apellido: 'Ruiz',
    presentacion: 'Analista de datos que también hace frontend',
    pronombres: [{ pronombre: 'EL' }],
    mediosDeContacto: [{ tipo: 'EMAIL', valor: 'martin.ruiz@mail.com' }],
    aceptaMensajesInternos: true,
    habilidadIds: [python.id, react.id],
  });

  return { devAnonima, devSinMatch, devSoloInterna, lucia, martin };
};
