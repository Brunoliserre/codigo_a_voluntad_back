/**
 * Este archivo no tiene código ejecutable: existe solo para que swagger-jsdoc
 * lea los comentarios @openapi de abajo y arme los schemas reutilizables
 * que se referencian desde las rutas con $ref.
 */

/**
 * @openapi
 * components:
 *   schemas:
 *     colectivos_body:
 *       type: object
 *       required: [nombre, descripcion, tipoColectivo]
 *       properties:
 *         nombre:
 *           type: string
 *           example: Comedor Alegre
 *         descripcion:
 *           type: string
 *           example: Comedor infantil ubicado en el barrio de Liniers
 *         ubicacion:
 *           type: string
 *           example: CABA
 *         tipoColectivo:
 *           type: string
 *           enum: [FUNDACION, ASOCIACION_BARRIAL, ONG, ASAMBLEA]
 *           example: ASOCIACION_BARRIAL
 *     habilidades_body:
 *       type: object
 *       required: [titulo, descripcion]
 *       properties:
 *         titulo:
 *           type: string
 *           example: Desarrollo Web React
 *         descripcion:
 *           type: string
 *           example: Desarrollo de interfaces con React
 *     colaboradoras_pronombres:
 *       type: object
 *       properties:
 *         pronombre:
 *           type: string
 *           enum: [EL, ELLA, ELLE, OTRO]
 *         otroPronombre:
 *           type: string
 *     colaboradoras_medio_de_contacto:
 *       type: object
 *       required: [tipo, valor]
 *       properties:
 *         tipo:
 *           type: string
 *           enum: [EMAIL, WHATSAPP, SMS]
 *           example: EMAIL
 *         valor:
 *           type: string
 *           example: superdev@mail.com
 *     colaboradoras_body:
 *       type: object
 *       description: >
 *         Una colaboradora se identifica con un nickname, o con nombre y apellido completos.
 *         Aceptar notificaciones externas exige aceptar mensajes internos y registrar al menos
 *         un medio de contacto. El medio preferido tiene que ser de un tipo registrado.
 *       properties:
 *         nickname:
 *           type: string
 *           example: superDev123
 *         nombre:
 *           type: string
 *           example: Ana
 *         apellido:
 *           type: string
 *           example: Pérez
 *         cuentaGithub:
 *           type: string
 *         cuentaGitlab:
 *           type: string
 *         presentacion:
 *           type: string
 *         mediosDeContacto:
 *           type: array
 *           description: Cero o más, son privados y no se muestran públicamente
 *           items:
 *             $ref: '#/components/schemas/colaboradoras_medio_de_contacto'
 *         aceptaMensajesInternos:
 *           type: boolean
 *           default: false
 *         aceptaNotificacionesExternas:
 *           type: boolean
 *           default: false
 *         medioPreferido:
 *           type: string
 *           enum: [EMAIL, WHATSAPP, SMS]
 *           example: EMAIL
 *         pronombres:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/colaboradoras_pronombres'
 *         habilidadIds:
 *           type: array
 *           items:
 *             type: string
 *             pattern: '^[0-9a-fA-F]{24}$'
 *           example: ['6ac69263c572246614386fa9']
 *     proyectos_compromiso:
 *       type: object
 *       required: [unidad, cantidad]
 *       properties:
 *         unidad:
 *           type: string
 *           enum: [HORAS_TOTALES, HORAS_SEMANALES, HORAS_MENSUALES]
 *           example: HORAS_SEMANALES
 *         cantidad:
 *           type: integer
 *           example: 6
 *     proyectos_body:
 *       type: object
 *       required: [titulo, descripcion, compromiso, colectivoId]
 *       properties:
 *         titulo:
 *           type: string
 *           example: Sitio web institucional
 *         descripcion:
 *           type: string
 *           example: Necesitamos una web para difundir la causa
 *         compromiso:
 *           $ref: '#/components/schemas/proyectos_compromiso'
 *         modalidades:
 *           type: array
 *           items:
 *             type: string
 *             enum: [GRATUITA, CON_INCENTIVO, CONTRATACION_EVENTUAL]
 *           example: [GRATUITA]
 *         habilidadIds:
 *           type: array
 *           items:
 *             type: integer
 *           example: [1, 2]
 *         colectivoId:
 *           type: integer
 *           example: 1
 *     colaboraciones_body:
 *       type: object
 *       required: [proyectoId, colaboradoraId]
 *       properties:
 *         proyectoId:
 *           type: integer
 *           example: 1
 *         colaboradoraId:
 *           type: integer
 *           example: 1
 *     mensajes_body:
 *       type: object
 *       required: [proyectoId, contenido]
 *       properties:
 *         proyectoId:
 *           type: string
 *           description: Proyecto desde el cual se envía; su colectivo es el remitente
 *           example: 6ac69263c572246614386fa9
 *         perfilId:
 *           type: string
 *           description: Perfil del proyecto por el que se contacta a la colaboradora (opcional)
 *           example: 6ac69263c572246614386fb1
 *         contenido:
 *           type: string
 *           maxLength: 1000
 *           example: Hola, tu perfil encaja con lo que buscamos. ¿Te interesa sumarte?
 *     mensajes_leido_body:
 *       type: object
 *       required: [leido]
 *       properties:
 *         leido:
 *           type: boolean
 *           enum: [true]
 *           example: true
 *     colaboradoras_preferencias_body:
 *       type: object
 *       minProperties: 1
 *       properties:
 *         aceptaMensajesInternos:
 *           type: boolean
 *           example: true
 *         aceptaNotificacionesExternas:
 *           type: boolean
 *           example: true
 *         medioPreferido:
 *           type: string
 *           nullable: true
 *           enum: [EMAIL, WHATSAPP, SMS]
 *           example: WHATSAPP
 *     mensajes_intento_de_envio:
 *       type: object
 *       description: Un intento de replicar el mensaje por un medio externo. Nunca incluye el valor del contacto
 *       properties:
 *         medio:
 *           type: string
 *           enum: [EMAIL, WHATSAPP, SMS]
 *           example: WHATSAPP
 *         estado:
 *           type: string
 *           enum: [ENVIADO, FALLIDO]
 *           example: FALLIDO
 *         fecha:
 *           type: string
 *           format: date-time
 *     mensajes_respuesta:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: 6ac69263c572246614386fb0
 *         colectivoId:
 *           type: string
 *           example: 6ac69263c572246614386fa8
 *         proyectoId:
 *           type: string
 *           example: 6ac69263c572246614386fa9
 *         perfilId:
 *           type: string
 *           nullable: true
 *           example: 6ac69263c572246614386fb1
 *         contenido:
 *           type: string
 *           example: Hola, tu perfil encaja con lo que buscamos. ¿Te interesa sumarte?
 *         fecha:
 *           type: string
 *           format: date-time
 *         leido:
 *           type: boolean
 *           example: false
 *         envioExterno:
 *           type: object
 *           properties:
 *             estado:
 *               type: string
 *               description: NO_APLICA si no hubo réplica externa; ENVIADA si algún medio la entregó; FALLIDA si fallaron todos
 *               enum: [NO_APLICA, ENVIADA, FALLIDA]
 *               example: ENVIADA
 *             intentos:
 *               type: array
 *               description: En el orden en que se probaron los medios
 *               items:
 *                 $ref: '#/components/schemas/mensajes_intento_de_envio'
 */
