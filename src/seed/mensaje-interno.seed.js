import * as mensajeService from '../services/mensaje-interno.service.js';

// Cada mensaje lo envía una cuenta del colectivo dueño del proyecto (web es de Comedor, gestion de Almas)
export const seedMensajes = async (
  { web, gestion },
  { devAnonima, devSoloInterna },
  { comedorLaura, comedorMarcos, almasEquipo }
) => {
  const frontend = await mensajeService.enviarMensaje(
    devAnonima.id,
    {
      proyectoId: web.id,
      perfilId: web.perfiles[0].id,
      contenido:
        'Hola, tu perfil encaja con el frontend de nuestro sitio web. ¿Te interesa sumarte?',
    },
    comedorLaura
  );

  await mensajeService.enviarMensaje(
    devAnonima.id,
    {
      proyectoId: gestion.id,
      contenido: 'Estamos buscando gente para el sistema de donaciones. ¿Podemos charlar?',
    },
    almasEquipo
  );

  // Sin réplica externa: devSoloInterna no aceptó notificaciones externas
  await mensajeService.enviarMensaje(
    devSoloInterna.id,
    {
      proyectoId: web.id,
      contenido:
        'Tu experiencia en backend nos viene bien para el sitio institucional. ¿Charlamos?',
    },
    comedorMarcos
  );

  // Uno leído y uno sin leer, para poder probar el filtro ?leido
  await mensajeService.actualizarLeido(devAnonima.id, frontend.id, true);
};
