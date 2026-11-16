import * as proyectoService from '../services/proyecto.service.js';

export const seedProyectos = async ({ react, node, python }, { comedor, almas }) => {
  const web = await proyectoService.crearProyecto({
    titulo: 'Sitio web institucional',
    descripcion: 'Necesitamos una web para difundir la causa',
    colectivoId: comedor.id,
    perfiles: [
      {
        descripcion: 'Desarrollo frontend',
        compromiso: { unidad: 'HORAS_SEMANALES', cantidad: 6 },
        modalidades: ['GRATUITA'],
        habilidadesRequeridasIds: [react.id],
        habilidadesOpcionalesIds: [node.id],
        // Sin cupo a propósito: la colección de Postman elige este perfil (el del proyecto activo de
        // Comedor Alegre que pide React) y acepta dos postulaciones en él. Con cupo, fallaría
      },
    ],
  });

  const gestion = await proyectoService.crearProyecto({
    titulo: 'Sistema de gestión de donaciones',
    descripcion: 'Necesitamos registrar y seguir las donaciones que recibimos',
    colectivoId: almas.id,
    enlaceSistema: 'https://donaciones.almascaritativas.org',
    enlaceCodigoFuente: 'https://github.com/almas-caritativas/gestion-donaciones',
    perfiles: [
      {
        descripcion: 'Tester',
        compromiso: { unidad: 'HORAS_MENSUALES', cantidad: 5 },
        modalidades: ['GRATUITA'],
        habilidadesRequeridasIds: [node.id],
        habilidadesOpcionalesIds: [],
        // Con cupo, para que se vea un perfil con lugares limitados (la seed de colaboraciones
        // ocupa uno y deja el otro libre). Postman no usa este proyecto
        cupo: 2,
      },
      {
        descripcion: 'Analista de datos',
        compromiso: { unidad: 'HORAS_MENSUALES', cantidad: 15 },
        modalidades: ['CON_INCENTIVO'],
        habilidadesRequeridasIds: [python.id],
        habilidadesOpcionalesIds: [],
      },
    ],
  });

  await proyectoService.agregarLogro(gestion.id, {
    descripcion: 'Primera versión en producción',
    porcentajeConcrecion: 40,
    fecha: new Date('2026-03-01'),
  });

  await proyectoService.agregarLogro(gestion.id, {
    descripcion: 'Reportes de donaciones por período',
    porcentajeConcrecion: 65,
    fecha: new Date('2026-04-15'),
  });

  const cerrado = await proyectoService.crearProyecto({
    titulo: 'App de inscripciones',
    descripcion: 'Proyecto ya finalizado, para probar que no acepta colaboraciones',
    colectivoId: comedor.id,
    perfiles: [
      {
        descripcion: 'Desarrollo mobile',
        compromiso: { unidad: 'HORAS_TOTALES', cantidad: 40 },
        modalidades: ['CONTRATACION_EVENTUAL'],
        habilidadesRequeridasIds: [react.id],
        habilidadesOpcionalesIds: [],
      },
    ],
  });

  await proyectoService.finalizarProyecto(cerrado.id);

  return { web, gestion, cerrado };
};

// La búsqueda es de cada perfil: «Sistema de gestión de donaciones» sigue buscando testers pero
// cerró la búsqueda de analistas de datos. Va aparte y después de las colaboraciones, porque la
// seed de colaboraciones se postula a ese perfil y un perfil cerrado no recibe postulaciones
export const cerrarBusquedaDeAnalistas = async ({ gestion }) => {
  const analista = gestion.perfiles.find((p) => p.descripcion === 'Analista de datos');
  await proyectoService.actualizarPerfil(gestion.id, analista.id, { busquedaAbierta: false });
};
