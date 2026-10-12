import * as mensajeService from '../services/mensaje-interno.service.js';

export const seedMensajes = async ({ web, gestion }, { devAnonima }) => {
  const frontend = await mensajeService.enviarMensaje(devAnonima.id, {
    proyectoId: web.id,
    perfilId: web.perfiles[0].id,
    contenido: 'Hola, tu perfil encaja con el frontend de nuestro sitio web. ¿Te interesa sumarte?',
  });

  await mensajeService.enviarMensaje(devAnonima.id, {
    proyectoId: gestion.id,
    contenido: 'Estamos buscando gente para el sistema de donaciones. ¿Podemos charlar?',
  });

  // Uno leído y uno sin leer, para poder probar el filtro ?leido
  await mensajeService.marcarComoLeido(devAnonima.id, frontend.id);
};
