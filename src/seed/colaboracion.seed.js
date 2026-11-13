import * as colaboracionService from '../services/colaboracion.service.js';
import { EstadoColaboracion } from '../domain/colaboracion/estado-colaboracion.js';

// Postulaciones y colaboraciones en todos los estados, para que las pantallas de postulaciones
// recibidas, Mis colaboraciones y Equipo tengan datos. Todo pasa por el service, con las mismas
// funciones que usan los endpoints: así la seed respeta el cupo, las habilidades requeridas y las
// transiciones de estado, y no puede dejar una colaboración en un estado imposible.
//
// El proyecto finalizado (cerrado) queda sin colaboraciones: hoy finalizar un proyecto no pasa sus
// aceptadas a FINALIZADA, así que una aceptada ahí quedaría "activa" en un proyecto terminado.

const postular = (proyecto, perfil, colaboradora, anonima = false) =>
  colaboracionService.postular({
    proyectoId: proyecto.id,
    perfilId: perfil.id,
    colaboradoraId: colaboradora.id,
    anonima,
  });

// Lo que hace el colectivo dueño del proyecto (aceptar, rechazar)
const resolver = (proyecto, postulacion, estado) =>
  colaboracionService.resolverPostulacion({ proyectoId: proyecto.id, id: postulacion.id, estado });

// Lo que hace la colaboradora sobre su propia postulación (cancelar, darse de baja)
const resolverPropia = (colaboradora, postulacion, estado, motivo = null) =>
  colaboracionService.resolverPostulacionPropia({
    colaboradoraId: colaboradora.id,
    id: postulacion.id,
    estado,
    motivo,
  });

export const seedColaboraciones = async (
  { web, gestion },
  { devAnonima, devSinMatch, devSoloInterna, lucia, martin }
) => {
  const [frontend] = web.perfiles;
  const [tester, analista] = gestion.perfiles;

  // Sitio web (Comedor Alegre), perfil Frontend con cupo 2: queda un lugar ocupado y una postulación
  // pendiente que el colectivo todavía puede aceptar
  const anonima = await postular(web, frontend, devAnonima, true);
  await resolver(web, anonima, EstadoColaboracion.ACEPTADA);

  await postular(web, frontend, lucia);

  // Un rechazo es permanente: Martín ya no puede volver a postularse a este proyecto
  const rechazada = await postular(web, frontend, martin);
  await resolver(web, rechazada, EstadoColaboracion.RECHAZADA);

  // Sistema de donaciones (Almas Caritativas)
  const activa = await postular(gestion, tester, devSoloInterna);
  await resolver(gestion, activa, EstadoColaboracion.ACEPTADA);

  // Participó y se fue: queda en el historial del proyecto y no puede volver a postularse
  const finalizada = await postular(gestion, tester, lucia);
  await resolver(gestion, finalizada, EstadoColaboracion.ACEPTADA);
  await resolverPropia(
    lucia,
    finalizada,
    EstadoColaboracion.FINALIZADA,
    'Ya no tengo tiempo para sostener el compromiso'
  );

  await postular(gestion, analista, devSinMatch);

  // La retiró antes de que el colectivo la viera: a diferencia del rechazo, puede volver a postularse
  const cancelada = await postular(gestion, analista, martin);
  await resolverPropia(martin, cancelada, EstadoColaboracion.CANCELADA);
};
