import swaggerJSDoc from 'swagger-jsdoc';

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Código a Voluntad',
      description:
        'API de la plataforma que vincula colectivos que necesitan software con personas colaboradoras del ámbito del desarrollo.',
      version: '1.0.0',
    },
    servers: [{ url: 'http://localhost:3000', description: 'Entorno local' }],
    tags: [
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
      { name: 'Colaboraciones', description: 'Anotación de personas colaboradoras a proyectos' },
      {
        name: 'Mensajes',
        description: 'Mensajes internos de los colectivos a colaboradoras que aceptaron recibirlos',
      },
      { name: 'Sistema', description: 'Endpoints operativos' },
    ],
  },
  // swagger-jsdoc lee los comentarios @openapi de TODOS los archivos que matcheen estos globs
  apis: ['./src/routes/*.js', './src/docs/*.js'],
};

export const swaggerSpec = swaggerJSDoc(options);
