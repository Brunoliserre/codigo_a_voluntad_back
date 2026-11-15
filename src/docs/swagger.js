import swaggerJSDoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Código a Voluntad',
      description:
        'API de la plataforma que vincula colectivos que necesitan software con personas colaboradoras del ámbito del desarrollo. ' +
        'Los errores usan un formato propio (status, message, timestamp) que por ahora no sigue application/problem+json. ' +
        'Los listados de colectivos, colaboradoras, proyectos, mensajes y postulaciones se paginan con pagina y limite, y se ordenan con orden (recientes por defecto); ' +
        'los demás devuelven la colección completa.',
      version: '2.0.0',
    },
    servers: [
      {
        url: 'https://ddsw-martes-2c2026-backend-group-7.onrender.com/api',
        description: 'Producción (Render)',
      },
      { url: 'http://localhost:3000/api', description: 'Entorno local' },
    ],
    tags: [
      { name: 'Auth', description: 'Registro, login y sesión (cookie httpOnly)' },
      { name: 'Colectivos', description: 'Organizaciones que llevan adelante una causa' },
      { name: 'Proyectos', description: 'Proyectos cargados por los colectivos' },
      {
        name: 'Habilidades',
        description: 'Habilidades de desarrollo precargadas por el equipo administrativo',
      },
      {
        name: 'Colaboradoras',
        description: 'Personas del ámbito del desarrollo que ofrecen sus conocimientos',
      },
      { name: 'Perfiles', description: 'Perfiles requeridos por un proyecto' },
      { name: 'Logros', description: 'Hitos de avance cargados en un proyecto' },
      { name: 'Colaboraciones', description: 'Anotación de personas colaboradoras a proyectos' },
      {
        name: 'Postulaciones',
        description: 'Postularse a un perfil, aceptar o rechazar, cancelar y desanotarse',
      },
      {
        name: 'Mensajes',
        description: 'Mensajes internos de los colectivos a colaboradoras que aceptaron recibirlos',
      },
      {
        name: 'Ubicaciones',
        description: 'Provincias y localidades del snapshot de Geo, para elegir la ubicación',
      },
      { name: 'Cifras', description: 'Números de la plataforma para la portada' },
      { name: 'Sistema', description: 'Endpoints operativos' },
    ],
  },
  // swagger-jsdoc lee los comentarios @openapi de TODOS los archivos que matcheen estos globs
  apis: ['./src/routes/*.js', './src/docs/*.js'],
};

export const swaggerSpec = swaggerJSDoc(options);
