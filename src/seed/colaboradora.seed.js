import * as colaboradoraService from '../services/colaboradora.service.js';

export const seedColaboradoras = async ({ react, python }) => {
  const devAnonima = await colaboradoraService.crearColaboradora({
    nickname: 'devAnonima',
    presentacion: 'Frontend con ganas de colaborar',
    mediosDeContacto: [{ tipo: 'EMAIL', valor: 'dev@mail.com' }],
    aceptaMensajesInternos: true,
    habilidadIds: [react.id],
  });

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

  return { devAnonima, devSinMatch };
};