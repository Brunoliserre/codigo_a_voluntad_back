// Material con el que el seed grande arma nombres, textos y perfiles. Todo es inventado: los emails
// usan example.org (reservado para ejemplos, no llega a nadie) y los teléfonos no son de nadie.

// Las tres del seed inicial (Desarrollo Web React, Desarrollo Backend Node y Desarrollo Python) ya
// existen: estas se suman al catálogo. El código se arma con el título, como en el alta de la API
export const HABILIDADES = [
  ['Desarrollo Mobile Android', 'Apps nativas para Android con Kotlin'],
  ['Desarrollo Mobile iOS', 'Apps nativas para iPhone con Swift'],
  ['Desarrollo Web Angular', 'Frontend con Angular y TypeScript'],
  ['Desarrollo Web Vue', 'Frontend con Vue'],
  ['Desarrollo Backend Java', 'APIs y servicios con Java y Spring'],
  ['Desarrollo Backend PHP', 'Sitios y APIs con PHP y Laravel'],
  ['WordPress', 'Sitios institucionales con WordPress'],
  ['Diseño UX', 'Investigación con usuarios, flujos y prototipos'],
  ['Diseño UI', 'Interfaces, sistemas de diseño y piezas visuales'],
  ['Accesibilidad web', 'Pautas WCAG, lectores de pantalla y navegación por teclado'],
  ['Testing manual', 'Casos de prueba y reporte de errores'],
  ['Testing automatizado', 'Pruebas automáticas de punta a punta y de integración'],
  ['Bases de datos SQL', 'Modelado y consultas en PostgreSQL y MySQL'],
  ['MongoDB', 'Modelado de documentos y consultas de agregación'],
  ['DevOps', 'Docker, integración continua y despliegues'],
  ['Infraestructura en la nube', 'Servidores, redes y costos en la nube'],
  ['Análisis de datos', 'Planillas, tableros e indicadores'],
  ['Ciencia de datos', 'Modelos estadísticos y aprendizaje automático'],
  ['Seguridad informática', 'Buenas prácticas, auditorías y manejo de accesos'],
  ['Gestión de proyectos', 'Planificación, seguimiento y coordinación de equipos'],
  ['Redacción técnica', 'Manuales, documentación y guías de uso'],
  ['Soporte técnico', 'Mantenimiento de equipos y redes de una organización'],
];

// Perfiles que piden los proyectos, con las habilidades (por título) que tiene sentido requerir
export const PERFILES = [
  ['Desarrollo frontend', ['Desarrollo Web React', 'Desarrollo Web Angular', 'Desarrollo Web Vue']],
  [
    'Desarrollo backend',
    ['Desarrollo Backend Node', 'Desarrollo Backend Java', 'Desarrollo Backend PHP'],
  ],
  ['Desarrollo mobile', ['Desarrollo Mobile Android', 'Desarrollo Mobile iOS']],
  ['Sitio en WordPress', ['WordPress', 'Desarrollo Backend PHP']],
  ['Diseño de experiencia', ['Diseño UX', 'Diseño UI']],
  ['Revisión de accesibilidad', ['Accesibilidad web', 'Diseño UX']],
  ['Tester', ['Testing manual', 'Testing automatizado']],
  ['Base de datos', ['Bases de datos SQL', 'MongoDB']],
  ['Infraestructura y despliegue', ['DevOps', 'Infraestructura en la nube']],
  ['Análisis de datos', ['Análisis de datos', 'Desarrollo Python', 'Ciencia de datos']],
  ['Seguridad', ['Seguridad informática']],
  ['Coordinación del proyecto', ['Gestión de proyectos']],
  ['Documentación', ['Redacción técnica']],
  ['Soporte de equipos', ['Soporte técnico']],
];

// Proyectos posibles: título y descripción. Cada colectivo toma algunos distintos
export const PROYECTOS = [
  ['Sitio web institucional', 'Una web para contar qué hacemos y cómo sumarse'],
  ['Sistema de turnos', 'Organizar los turnos de atención sin planillas en papel'],
  ['Registro de donaciones', 'Llevar la cuenta de lo que entra y lo que se entrega'],
  ['App de voluntariado', 'Que las personas voluntarias vean y elijan sus tareas desde el celular'],
  ['Inventario del depósito', 'Saber qué hay en el depósito y qué está por vencer'],
  ['Mapa de recursos del barrio', 'Un mapa con comedores, salitas y espacios de ayuda cercanos'],
  ['Campus de capacitaciones', 'Cursos en línea para quienes participan de la organización'],
  ['Padrón de familias', 'Un registro ordenado y privado de las familias que acompañamos'],
  ['Tablero de indicadores', 'Ver de un vistazo cuánta gente atendimos cada mes'],
  ['Biblioteca digital', 'Catalogar y prestar los libros de la biblioteca popular'],
  ['Agenda de actividades', 'Publicar talleres y actividades y recibir inscripciones'],
  ['Red de huertas', 'Coordinar semillas, cosechas y jornadas entre huertas comunitarias'],
  ['Bolsa de trabajo', 'Conectar a vecinas y vecinos con ofertas de trabajo de la zona'],
  ['Seguimiento de casos', 'Acompañar cada caso con un historial claro y confidencial'],
  ['Tienda solidaria', 'Vender en línea lo que producen los talleres de la organización'],
  ['Migración de planillas', 'Pasar años de planillas sueltas a una base de datos'],
  ['Encuesta anual', 'Relevar necesidades del barrio y procesar los resultados'],
  ['Renovación de la red interna', 'Ordenar las computadoras y la red de la sede'],
  ['Newsletter mensual', 'Mandar novedades a socias, socios y donantes'],
  ['Reserva de espacios', 'Que las organizaciones del barrio reserven el salón compartido'],
  ['Rendición de cuentas', 'Publicar en qué se usó cada peso que recibimos'],
  ['Asistente de trámites', 'Guiar paso a paso los trámites más consultados'],
];

export const LOGROS = [
  'Relevamiento de necesidades terminado',
  'Primer prototipo validado con el equipo',
  'Versión de prueba en uso',
  'Carga de los datos históricos',
  'Capacitación al equipo de la organización',
  'Primera versión en producción',
  'Mejoras a partir de los comentarios',
  'Documentación de uso entregada',
];

const PREFIJOS_COLECTIVO = {
  FUNDACION: ['Fundación'],
  ASOCIACION_BARRIAL: ['Asociación Vecinal', 'Centro Vecinal', 'Comedor', 'Merendero'],
  ONG: ['Red', 'Proyecto', 'Colectivo'],
  ASAMBLEA: ['Asamblea', 'Cooperativa'],
};

const NUCLEOS_COLECTIVO = [
  'Manos Unidas',
  'Sol Naciente',
  'Raíces',
  'Abrazo',
  'Horizonte',
  'Semillas',
  'Puentes',
  'Tejiendo Redes',
  'El Hornero',
  'Los Aromos',
  'La Esperanza',
  'Nuevo Amanecer',
  'Ronda',
  'Camino Andado',
  'Mate Cocido',
  'La Olla',
  'Brote',
  'Faro',
  'Vecinos en Acción',
  'Germinar',
  'Huellas',
  'Ceibo',
  'Algarrobo',
  'Andares',
  'Encuentro',
  'Mil Manos',
  'Cardón',
  'Arcoíris',
  'Lapacho',
  'Chañar',
  'Retoño',
  'Pan Compartido',
  'Tierra Fértil',
  'Sur',
  'Andamio',
  'Nido',
  'Cumbre',
  'Jacarandá',
  'Palo Borracho',
  'Viento Norte',
  'Ñandutí',
  'Malvón',
];

export const DESCRIPCIONES_COLECTIVO = [
  'Acompañamos a familias del barrio con alimentos y apoyo escolar',
  'Trabajamos por el acceso a la tecnología en escuelas públicas',
  'Organizamos talleres de oficios para jóvenes',
  'Sostenemos un comedor y una merienda todos los días',
  'Promovemos la economía social y los emprendimientos locales',
  'Defendemos el ambiente y cuidamos los espacios verdes',
  'Acompañamos a personas mayores que viven solas',
  'Damos clases de alfabetización para personas adultas',
  'Hacemos actividades culturales y deportivas para chicos y chicas',
  'Asesoramos en trámites y derechos a quien lo necesite',
];

// Colectivos de alcance nacional (sin localidad): actúan en todas las provincias
export const COLECTIVOS_NACIONALES = [
  ['Red Federal de Bancos de Alimentos', 'ONG', 'Coordinamos bancos de alimentos de todo el país'],
  [
    'Fundación Conectar Escuelas',
    'FUNDACION',
    'Llevamos conectividad a escuelas rurales de todo el país',
  ],
  [
    'Asamblea Nacional por la Vivienda',
    'ASAMBLEA',
    'Organizaciones de todo el país por el acceso a la vivienda',
  ],
  ['Red de Bibliotecas Populares', 'ONG', 'Bibliotecas populares de las 24 jurisdicciones'],
  [
    'Fundación Mujeres en Tecnología',
    'FUNDACION',
    'Formamos mujeres y diversidades en tecnología en todo el país',
  ],
  ['Red Solidaria de Emergencias', 'ONG', 'Respondemos a emergencias en cualquier provincia'],
];

export const NOMBRES = [
  'Sofía',
  'Valentina',
  'Camila',
  'Martina',
  'Lucía',
  'Julieta',
  'Florencia',
  'Agustina',
  'Carolina',
  'Paula',
  'Micaela',
  'Rocío',
  'Daniela',
  'Milagros',
  'Belén',
  'Natalia',
  'Mariana',
  'Lautaro',
  'Santiago',
  'Mateo',
  'Joaquín',
  'Tomás',
  'Benjamín',
  'Facundo',
  'Nicolás',
  'Juan',
  'Agustín',
  'Federico',
  'Gonzalo',
  'Matías',
  'Ezequiel',
  'Diego',
  'Lucas',
  'Ignacio',
  'Bruno',
  'Alex',
  'Ariel',
  'Noa',
  'Sasha',
  'Andrea',
];

export const APELLIDOS = [
  'González',
  'Rodríguez',
  'Fernández',
  'López',
  'Martínez',
  'García',
  'Pérez',
  'Sánchez',
  'Romero',
  'Díaz',
  'Álvarez',
  'Torres',
  'Ruiz',
  'Ramírez',
  'Flores',
  'Acosta',
  'Benítez',
  'Medina',
  'Herrera',
  'Suárez',
  'Aguirre',
  'Giménez',
  'Molina',
  'Castro',
  'Ortiz',
  'Silva',
  'Rojas',
  'Núñez',
  'Luna',
  'Juárez',
  'Cabrera',
  'Ríos',
  'Ferreyra',
  'Godoy',
  'Morales',
  'Sosa',
  'Quiroga',
  'Ledesma',
  'Vega',
  'Paz',
];

export const NICKNAMES = [
  'codeMate',
  'bitSolidario',
  'pixelDelSur',
  'devDeBarrio',
  'nubeAustral',
  'byteAmigo',
  'tecladoLibre',
  'loopInfinito',
  'patoQA',
  'datoSuelto',
  'mateYCodigo',
  'gatoDev',
  'ramaMain',
  'commitDiario',
  'sinBugs',
  'puntoYComa',
  'hornero404',
  'teruTeru',
];

export const PRESENTACIONES = [
  'Trabajo en sistemas y quiero poner mis horas libres al servicio de una causa',
  'Estudio en la UTN y busco experiencia real ayudando a organizaciones',
  'Me jubilé hace poco y tengo tiempo y años de oficio para compartir',
  'Hago freelance y puedo dedicar algunas horas por semana',
  'Me interesa la tecnología con impacto social',
  'Colaboré antes con otras organizaciones y me gustaría seguir haciéndolo',
  'Prefiero tareas acotadas que pueda hacer los fines de semana',
  'Me gusta enseñar: puedo capacitar al equipo además de desarrollar',
];

export const MENSAJES = [
  'Hola, vimos tu perfil y creemos que podés aportar mucho a este proyecto. ¿Charlamos?',
  'Estamos armando el equipo y tu experiencia nos vendría muy bien. ¿Te interesa?',
  '¡Gracias por registrarte! Tenemos un perfil abierto que encaja con lo que hacés.',
  '¿Tendrías un rato esta semana para una videollamada corta y contarte el proyecto?',
  'Buscamos a alguien con tus habilidades para una tarea puntual. Avisanos si te sirve.',
  'Te escribimos para contarte que el proyecto avanzó y hay lugar para sumarse.',
];

export const MOTIVOS_DE_BAJA = [
  'Ya no tengo tiempo para sostener el compromiso',
  'Cambié de trabajo y no llego con los horarios',
  'Terminé la parte que me tocaba',
];

// Nombre único para un colectivo con localidad: prefijo del tipo + núcleo (+ localidad si se repite)
export const nombreDeColectivo = (azar, tipo, localidad, usados) => {
  for (let intento = 0; intento < 20; intento += 1) {
    const nombre = `${azar.elegir(PREFIJOS_COLECTIVO[tipo])} ${azar.elegir(NUCLEOS_COLECTIVO)}`;
    if (!usados.has(nombre)) return nombre;
  }
  return `${azar.elegir(PREFIJOS_COLECTIVO[tipo])} ${azar.elegir(NUCLEOS_COLECTIVO)} de ${localidad}`;
};

// Para el texto de la cuenta y los ejemplos: sin acentos ni espacios, en minúsculas
export const slug = (texto) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
