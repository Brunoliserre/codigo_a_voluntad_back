/**
 * Este archivo no tiene código ejecutable: existe solo para que swagger-jsdoc
 * lea los comentarios @openapi de abajo y arme los componentes reutilizables
 * (schemas, parámetros, respuestas y headers) que se referencian desde las
 * rutas con $ref.
 */

/**
 * @openapi
 * components:
 *   securitySchemes:
 *     cookieSesion:
 *       type: apiKey
 *       in: cookie
 *       name: token
 *       description: JWT que deja POST /auth/login en una cookie httpOnly. El navegador la manda sola
 *         en cada request, así que en esta página alcanza con hacer login con Try it out.
 *   parameters:
 *     id:
 *       name: id
 *       in: path
 *       required: true
 *       schema:
 *         $ref: '#/components/schemas/id'
 *     q:
 *       name: q
 *       in: query
 *       description: Texto a buscar, sin distinguir mayúsculas ni acentos y en cualquier parte del
 *         campo. En proyectos busca en el título y la descripción; en colaboradoras, en el nickname,
 *         el nombre, el apellido y la presentación; en colectivos, en el nombre. Entre 1 y 100
 *         caracteres.
 *       schema:
 *         type: string
 *         minLength: 1
 *         maxLength: 100
 *       example: comedor
 *     pagina:
 *       name: pagina
 *       in: query
 *       description: Número de página, empezando en 1
 *       schema:
 *         type: integer
 *         minimum: 1
 *         default: 1
 *     limite:
 *       name: limite
 *       in: query
 *       description: Cantidad de resultados por página
 *       schema:
 *         type: integer
 *         minimum: 1
 *         maximum: 50
 *         default: 10
 *     orden:
 *       name: orden
 *       in: query
 *       description: Orden de alta de los resultados. recientes (por defecto) devuelve primero lo
 *         último que se dio de alta; antiguos, lo primero.
 *       schema:
 *         type: string
 *         enum:
 *         - recientes
 *         - antiguos
 *         default: recientes
 *     ordenProyectos:
 *       name: orden
 *       in: query
 *       description: Orden de los proyectos. recientes (por defecto) devuelve primero el último dado
 *         de alta; antiguos, el primero; titulo, alfabético de la A a la Z; avance, el de mayor
 *         porcentaje de concreción primero; cierre, el que antes cierra la búsqueda de alguno de sus
 *         perfiles abiertos (después los que buscan sin fecha de cierre y al final los que ya no
 *         buscan).
 *       schema:
 *         type: string
 *         enum:
 *         - recientes
 *         - antiguos
 *         - titulo
 *         - avance
 *         - cierre
 *         default: recientes
 *     perfilId:
 *       name: perfilId
 *       in: path
 *       required: true
 *       schema:
 *         $ref: '#/components/schemas/id'
 *     logroId:
 *       name: logroId
 *       in: path
 *       required: true
 *       schema:
 *         $ref: '#/components/schemas/id'
 *     postulacionId:
 *       name: postulacionId
 *       in: path
 *       required: true
 *       schema:
 *         $ref: '#/components/schemas/id'
 *     mensajeId:
 *       name: mensajeId
 *       in: path
 *       required: true
 *       schema:
 *         $ref: '#/components/schemas/id'
 *   responses:
 *     ErrorValidacion:
 *       description: Datos inválidos, campos desconocidos o ids mal formados
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/error_respuesta'
 *     ProyectoModificado:
 *       description: Otro pedido guardó el proyecto mientras se procesaba este (por ejemplo, lo
 *         finalizó). No se pisa ese cambio; hay que volver a cargar el proyecto y reintentar
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/error_respuesta'
 *     NoEncontrado:
 *       description: No existe el recurso de la URL
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/error_respuesta'
 *     MetodoNoPermitido:
 *       description: La ruta no admite ese método
 *       headers:
 *         Allow:
 *           description: Métodos válidos para la ruta
 *           schema:
 *             type: string
 *             example: GET, HEAD, OPTIONS, POST
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/error_respuesta'
 *     ReferenciaInexistente:
 *       description: El body referencia un recurso que no existe
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/error_respuesta'
 *     ServicioNoDisponible:
 *       description: El snapshot de Geo todavía no está cargado (la API lo reintenta sola)
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/error_respuesta'
 *     NoAutenticado:
 *       description: No mandó el token (cookie "token"), o el token es inválido o venció
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/error_respuesta'
 *     SinPermiso:
 *       description: Hay sesión, pero el usuario no es el dueño del recurso o su rol no alcanza
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/error_respuesta'
 *   headers:
 *     CookieConToken:
 *       description: 'Cookie httpOnly "token" con el JWT firmado (vence en 1 hora). El navegador la manda
 *         sola en cada request y JavaScript no la puede leer'
 *       schema:
 *         type: string
 *         example: token=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...; Max-Age=3600; Path=/; HttpOnly; SameSite=Lax
 */

/**
 * @openapi
 * components:
 *   schemas:
 *     id:
 *       type: string
 *       format: uuid
 *       description: Id de dominio (UUID) generado por la aplicación
 *       example: 6ac69263-c572-4246-a614-386fa9000000
 *     pagina_respuesta:
 *       type: object
 *       description: Datos de navegación de un listado paginado. Los resultados van en "resultados".
 *       properties:
 *         pagina:
 *           type: integer
 *           description: Página devuelta
 *           example: 1
 *         limite:
 *           type: integer
 *           description: Cantidad máxima de resultados por página
 *           example: 10
 *         total:
 *           type: integer
 *           description: Cantidad total de resultados que cumplen el filtro, sin paginar
 *           example: 23
 *         totalPaginas:
 *           type: integer
 *           description: Cantidad de páginas (0 si no hay resultados)
 *           example: 3
 *     error_respuesta:
 *       type: object
 *       description: >
 *         Formato propio de errores. Por ahora no sigue application/problem+json (RFC 9457).
 *       properties:
 *         status:
 *           type: string
 *           description: fail para los 4xx y error para los 5xx
 *           enum: [fail, error]
 *         codigo:
 *           type: string
 *           description: >
 *             Identificador estable del error. Es lo que el cliente tiene que usar para decidir
 *             qué hacer: el texto de message puede cambiar, el código no.
 *           enum:
 *             - DATOS_INVALIDOS
 *             - JSON_INVALIDO
 *             - PEDIDO_INVALIDO
 *             - NO_AUTENTICADO
 *             - CREDENCIALES_INVALIDAS
 *             - SIN_PERMISO
 *             - NO_ENCONTRADO
 *             - METODO_NO_PERMITIDO
 *             - PROYECTO_FINALIZADO
 *             - BUSQUEDA_CERRADA
 *             - CUPO_COMPLETO
 *             - CUPO_MENOR_QUE_ACEPTADAS
 *             - PERFIL_CON_COLABORACIONES
 *             - EMAIL_EN_USO
 *             - HABILIDAD_DUPLICADA
 *             - ESTADO_COLABORACION_INVALIDO
 *             - COLABORACION_MODIFICADA
 *             - PROYECTO_MODIFICADO
 *             - POSTULACION_EN_CURSO
 *             - POSTULACION_RECHAZADA
 *             - POSTULACION_DADA_DE_BAJA
 *             - HABILIDAD_INCOMPATIBLE
 *             - REFERENCIA_INEXISTENTE
 *             - FECHA_DE_CIERRE_VENCIDA
 *             - MENSAJERIA_NO_ACEPTADA
 *             - MEDIO_PREFERIDO_NO_REGISTRADO
 *             - SIN_MEDIOS_DE_CONTACTO
 *             - SIN_IDENTIFICACION
 *             - CONSENTIMIENTO_INCONSISTENTE
 *             - SERVICIO_EXTERNO
 *             - SNAPSHOT_NO_DISPONIBLE
 *             - ERROR_INTERNO
 *           example: CUPO_COMPLETO
 *         message:
 *           type: string
 *           example: "Error en el campo 'nombre': Es obligatorio"
 *         timestamp:
 *           type: string
 *           format: date-time
 *         errores:
 *           type: array
 *           description: Solo en los 400 de validación, uno por campo con error
 *           items:
 *             type: object
 *             properties:
 *               campo:
 *                 type: string
 *                 example: nombre
 *               mensaje:
 *                 type: string
 *                 example: Es obligatorio
 *     colectivos_body:
 *       type: object
 *       required: [nombre, descripcion, tipoColectivo]
 *       properties:
 *         nombre:
 *           type: string
 *           maxLength: 100
 *           example: Comedor Alegre
 *         descripcion:
 *           type: string
 *           maxLength: 2000
 *           example: Comedor infantil ubicado en el barrio de Liniers
 *         localidadId:
 *           type: string
 *           pattern: '^\d+$'
 *           description: >
 *             Id de localidad de la API de Geo Information. Es opcional: sin ella el colectivo
 *             es de alcance nacional. Si la localidad no existe responde 400.
 *           example: '1401401002'
 *         tipoColectivo:
 *           type: string
 *           enum: [FUNDACION, ASOCIACION_BARRIAL, ONG, ASAMBLEA]
 *           example: ASOCIACION_BARRIAL
 *     colectivos_actualizar_body:
 *       type: object
 *       minProperties: 1
 *       properties:
 *         nombre:
 *           type: string
 *           maxLength: 100
 *           example: Comedor Alegre
 *         descripcion:
 *           type: string
 *           maxLength: 2000
 *           example: Comedor infantil y merendero del barrio de Liniers
 *         localidadId:
 *           type: string
 *           nullable: true
 *           pattern: '^\d+$'
 *           description: Id de localidad de Geo. Con null se borra la ubicación (alcance nacional).
 *           example: '1401401002'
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
 *           maxLength: 100
 *           example: Desarrollo Web React
 *         descripcion:
 *           type: string
 *           example: Desarrollo de interfaces con React
 *     habilidades_patch_body:
 *       type: object
 *       additionalProperties: false
 *       required: [titulo]
 *       properties:
 *         titulo:
 *           type: string
 *           maxLength: 100
 *           example: Desarrollo web con React
 *     colaboradoras_pronombres:
 *       type: object
 *       properties:
 *         pronombre:
 *           type: string
 *           enum: [EL, ELLA, ELLE, OTRO]
 *         otroPronombre:
 *           type: string
 *           maxLength: 30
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
 *           description: >
 *             Un email si el tipo es EMAIL. Para WHATSAPP y SMS, un teléfono con código de área:
 *             de 8 a 15 dígitos, que puede llevar espacios, guiones, paréntesis y un + al principio
 *             (por ejemplo +54 9 11 2332-4212).
 *           example: superdev@mail.com
 *     colaboradoras_medio_de_contacto_respuesta:
 *       type: object
 *       description: Solo el tipo; el valor del contacto es privado y no se devuelve
 *       required: [tipo]
 *       properties:
 *         tipo:
 *           type: string
 *           enum: [EMAIL, WHATSAPP, SMS]
 *           example: EMAIL
 *     colaboradoras_body:
 *       type: object
 *       description: >
 *         Una colaboradora se identifica con un nickname, o con nombre y apellido completos.
 *         Aceptar notificaciones externas exige aceptar mensajes internos y registrar al menos
 *         un medio de contacto. El medio preferido tiene que ser de un tipo registrado.
 *       properties:
 *         nickname:
 *           type: string
 *           maxLength: 40
 *           example: superDev123
 *         nombre:
 *           type: string
 *           maxLength: 60
 *           example: Ana
 *         apellido:
 *           type: string
 *           maxLength: 60
 *           example: Pérez
 *         cuentaGithub:
 *           type: string
 *           pattern: '^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$'
 *           description: Nombre de usuario de GitHub, no la dirección del perfil
 *           example: anaperez
 *         cuentaGitlab:
 *           type: string
 *           pattern: '^[A-Za-z0-9_](?:[A-Za-z0-9_.-]{0,253}[A-Za-z0-9_-])?$'
 *           description: Nombre de usuario de GitLab, no la dirección del perfil
 *           example: anaperez
 *         presentacion:
 *           type: string
 *           maxLength: 1000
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
 *             $ref: '#/components/schemas/id'
 *     proyectos_compromiso:
 *       type: object
 *       required: [unidad, cantidad]
 *       properties:
 *         unidad:
 *           type: string
 *           enum: [HORAS_TOTALES, HORAS_SEMANALES, HORAS_MENSUALES]
 *           example: HORAS_SEMANALES
 *         cantidad:
 *           type: number
 *           exclusiveMinimum: 0
 *           example: 6
 *     perfiles_body:
 *       type: object
 *       required: [descripcion, compromiso, modalidades, habilidadesRequeridasIds]
 *       properties:
 *         descripcion:
 *           type: string
 *           example: Tester
 *         compromiso:
 *           $ref: '#/components/schemas/proyectos_compromiso'
 *         modalidades:
 *           type: array
 *           minItems: 1
 *           items:
 *             type: string
 *             enum: [GRATUITA, CON_INCENTIVO, CONTRATACION_EVENTUAL]
 *           example: [GRATUITA]
 *         habilidadesRequeridasIds:
 *           type: array
 *           minItems: 1
 *           items:
 *             $ref: '#/components/schemas/id'
 *         habilidadesOpcionalesIds:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/id'
 *         cupo:
 *           type: integer
 *           minimum: 1
 *           description: Límite de colaboraciones del perfil. Si se omite, no hay límite
 *           example: 2
 *         busquedaAbierta:
 *           type: boolean
 *           default: true
 *           description: Si el perfil recibe postulaciones. Si se omite, la búsqueda nace abierta
 *         busquedaHasta:
 *           type: string
 *           format: date-time
 *           description: Fecha límite de la búsqueda del perfil. Si se omite, no tiene fecha de cierre
 *     logros_body:
 *       type: object
 *       required: [descripcion, porcentajeConcrecion]
 *       properties:
 *         descripcion:
 *           type: string
 *           example: Primer prototipo funcionando
 *         porcentajeConcrecion:
 *           type: number
 *           minimum: 0
 *           maximum: 100
 *           example: 30
 *         fecha:
 *           type: string
 *           format: date-time
 *           description: Si se omite se usa la fecha actual
 *     perfiles_cambios_body:
 *       type: object
 *       minProperties: 1
 *       description: Todos los campos son opcionales, pero hay que enviar al menos uno
 *       properties:
 *         descripcion:
 *           type: string
 *           example: Tester E2E
 *         compromiso:
 *           $ref: '#/components/schemas/proyectos_compromiso'
 *         modalidades:
 *           type: array
 *           minItems: 1
 *           items:
 *             type: string
 *             enum: [GRATUITA, CON_INCENTIVO, CONTRATACION_EVENTUAL]
 *           example: [GRATUITA, CON_INCENTIVO]
 *         habilidadesRequeridasIds:
 *           type: array
 *           minItems: 1
 *           items:
 *             $ref: '#/components/schemas/id'
 *         habilidadesOpcionalesIds:
 *           type: array
 *           description: Con una lista vacía se quitan todas las opcionales
 *           items:
 *             $ref: '#/components/schemas/id'
 *         cupo:
 *           type: integer
 *           minimum: 1
 *           nullable: true
 *           description: Con null se quita el límite
 *           example: 3
 *         busquedaAbierta:
 *           type: boolean
 *           description: Abre o cierra la búsqueda del perfil
 *           example: false
 *         busquedaHasta:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: Fecha de cierre de la búsqueda del perfil; con null queda sin fecha
 *           example: '2026-12-31T23:59:59Z'
 *     logros_cambios_body:
 *       type: object
 *       minProperties: 1
 *       description: Todos los campos son opcionales, pero hay que enviar al menos uno
 *       properties:
 *         descripcion:
 *           type: string
 *           example: Prototipo validado con el colectivo
 *         porcentajeConcrecion:
 *           type: number
 *           minimum: 0
 *           maximum: 100
 *           example: 45
 *         fecha:
 *           type: string
 *           format: date-time
 *     proyectos_body:
 *       type: object
 *       required: [titulo, descripcion, perfiles]
 *       properties:
 *         titulo:
 *           type: string
 *           example: Sitio web institucional
 *         descripcion:
 *           type: string
 *           example: Necesitamos una web para difundir la causa
 *         perfiles:
 *           type: array
 *           minItems: 1
 *           items:
 *             $ref: '#/components/schemas/perfiles_body'
 *         enlaceSistema:
 *           type: string
 *           format: uri
 *         enlaceCodigoFuente:
 *           type: string
 *           format: uri
 *     proyectos_actualizar_body:
 *       type: object
 *       minProperties: 1
 *       properties:
 *         titulo:
 *           type: string
 *           example: Sitio web del comedor
 *         descripcion:
 *           type: string
 *           example: Necesitamos una web para difundir la causa
 *         enlaceSistema:
 *           type: string
 *           format: uri
 *           nullable: true
 *           description: Con null se borra
 *         enlaceCodigoFuente:
 *           type: string
 *           format: uri
 *           nullable: true
 *           description: Con null se borra
 *         estado:
 *           type: string
 *           description: Finaliza el proyecto. Es la única transición admitida
 *           enum: [FINALIZADO]
 *     postulaciones_body:
 *       type: object
 *       required: [perfilId]
 *       properties:
 *         perfilId:
 *           $ref: '#/components/schemas/id'
 *         anonima:
 *           type: boolean
 *           default: false
 *           description: Si es true la contribución figura en la plataforma sin indicar quién la hizo
 *     postulaciones_cambio_colectivo_body:
 *       type: object
 *       required: [estado]
 *       properties:
 *         estado:
 *           type: string
 *           enum: [ACEPTADA, RECHAZADA, FINALIZADA]
 *           description: ACEPTADA y RECHAZADA resuelven una postulación pendiente. FINALIZADA da de
 *             baja a una aceptada.
 *         motivo:
 *           type: string
 *           description: Solo con FINALIZADA, opcional
 *     postulaciones_cambio_colaboradora_body:
 *       type: object
 *       required: [estado]
 *       properties:
 *         estado:
 *           type: string
 *           enum: [CANCELADA, FINALIZADA]
 *           description: CANCELADA retira una postulación pendiente. FINALIZADA es la desanotación
 *             de una aceptada.
 *         motivo:
 *           type: string
 *           description: Solo con FINALIZADA, opcional
 *     mensajes_body:
 *       type: object
 *       required: [proyectoId, contenido]
 *       properties:
 *         proyectoId:
 *           type: string
 *           description: Proyecto desde el cual se envía; tiene que ser de un colectivo del usuario logueado
 *           example: 6ac69263-c572-4246-a614-386fa9000000
 *         perfilId:
 *           type: string
 *           description: Perfil del proyecto por el que se contacta a la colaboradora (opcional)
 *           example: 6ac69263-c572-4246-a614-386fb1000000
 *         contenido:
 *           type: string
 *           maxLength: 1000
 *           example: Hola, tu perfil encaja con lo que buscamos. ¿Te interesa sumarte?
 *     mensajes_no_leidos_respuesta:
 *       type: object
 *       required: [total]
 *       properties:
 *         total:
 *           type: integer
 *           minimum: 0
 *           description: Cantidad de mensajes sin leer de la bandeja
 *           example: 3
 *     mensajes_leido_body:
 *       type: object
 *       required: [leido]
 *       properties:
 *         leido:
 *           type: boolean
 *           description: true lo marca como leído; false lo vuelve a dejar sin leer
 *           example: true
 *     auth_registro_body:
 *       type: object
 *       required: [tipo, email, password]
 *       description: 'Con tipo COLABORADORA se envía "colaboradora"; con tipo COLECTIVO, "colectivo"'
 *       properties:
 *         tipo:
 *           type: string
 *           enum: [COLABORADORA, COLECTIVO]
 *           example: COLABORADORA
 *         email:
 *           type: string
 *           format: email
 *           example: ana@mail.com
 *         password:
 *           type: string
 *           minLength: 8
 *           maxLength: 128
 *           example: unaClaveSegura
 *         colaboradora:
 *           $ref: '#/components/schemas/colaboradoras_body'
 *         colectivo:
 *           $ref: '#/components/schemas/colectivos_body'
 *     auth_login_body:
 *       type: object
 *       required: [email, password]
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           example: ana@mail.com
 *         password:
 *           type: string
 *           example: unaClaveSegura
 *     colaboradoras_actualizar_body:
 *       type: object
 *       minProperties: 1
 *       description: >
 *         Solo se cambian los campos enviados. Los textos con null se borran y las listas se
 *         reemplazan enteras ([] las vacía). Las reglas del alta se validan sobre el resultado.
 *       properties:
 *         nickname:
 *           type: string
 *           nullable: true
 *           maxLength: 40
 *           example: superDev123
 *         nombre:
 *           type: string
 *           nullable: true
 *           maxLength: 60
 *           example: Ana
 *         apellido:
 *           type: string
 *           nullable: true
 *           maxLength: 60
 *           example: Pérez
 *         cuentaGithub:
 *           type: string
 *           nullable: true
 *           pattern: '^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$'
 *           description: Nombre de usuario de GitHub, no la dirección del perfil
 *           example: anaperez
 *         cuentaGitlab:
 *           type: string
 *           nullable: true
 *           pattern: '^[A-Za-z0-9_](?:[A-Za-z0-9_.-]{0,253}[A-Za-z0-9_-])?$'
 *           description: Nombre de usuario de GitLab, no la dirección del perfil
 *           example: anaperez
 *         presentacion:
 *           type: string
 *           nullable: true
 *           maxLength: 1000
 *           example: Desarrolladora backend con ganas de ayudar
 *         mediosDeContacto:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/colaboradoras_medio_de_contacto'
 *         pronombres:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/colaboradoras_pronombres'
 *         habilidadIds:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/id'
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
 */

/**
 * @openapi
 * components:
 *   schemas:
 *     habilidades_respuesta:
 *       type: object
 *       properties:
 *         id:
 *           $ref: '#/components/schemas/id'
 *         titulo:
 *           type: string
 *           example: Desarrollo Web React
 *         codigo:
 *           type: string
 *           description: Título normalizado en snake case
 *           example: desarrollo_web_react
 *         descripcion:
 *           type: string
 *     cifras_respuesta:
 *       type: object
 *       properties:
 *         proyectosActivos:
 *           type: integer
 *           minimum: 0
 *           description: Proyectos en estado ACTIVO
 *         colectivos:
 *           type: integer
 *           minimum: 0
 *           description: Colectivos registrados
 *         colaboradoras:
 *           type: integer
 *           minimum: 0
 *           description: Personas registradas para colaborar
 *         colaboraciones:
 *           type: integer
 *           minimum: 0
 *           description: Colaboraciones aceptadas y finalizadas. No cuenta las postulaciones
 *             pendientes, rechazadas ni canceladas
 *     provincias_respuesta:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: '14'
 *         nombre:
 *           type: string
 *           example: Córdoba
 *     localidades_respuesta:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           description: El localidadId que se manda al registrar un colectivo
 *           example: '1401401002'
 *         nombre:
 *           type: string
 *           example: La Floresta
 *         municipio:
 *           type: object
 *           nullable: true
 *           description: null si la localidad no pertenece a ningún municipio
 *           properties:
 *             id:
 *               type: string
 *               example: '140077'
 *             nombre:
 *               type: string
 *               example: Córdoba
 *     colectivos_respuesta:
 *       type: object
 *       properties:
 *         id:
 *           $ref: '#/components/schemas/id'
 *         nombre:
 *           type: string
 *         descripcion:
 *           type: string
 *         tipoColectivo:
 *           type: string
 *           enum: [FUNDACION, ASOCIACION_BARRIAL, ONG, ASAMBLEA]
 *         ubicacion:
 *           type: object
 *           nullable: true
 *           description: null si el colectivo es de alcance nacional
 *           properties:
 *             provincia:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 nombre:
 *                   type: string
 *             municipio:
 *               type: object
 *               nullable: true
 *               properties:
 *                 id:
 *                   type: string
 *                 nombre:
 *                   type: string
 *             localidad:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 nombre:
 *                   type: string
 *         alcanceNacional:
 *           type: boolean
 *     perfiles_respuesta:
 *       type: object
 *       properties:
 *         id:
 *           $ref: '#/components/schemas/id'
 *         descripcion:
 *           type: string
 *         compromiso:
 *           $ref: '#/components/schemas/proyectos_compromiso'
 *         modalidades:
 *           type: array
 *           items:
 *             type: string
 *             enum: [GRATUITA, CON_INCENTIVO, CONTRATACION_EVENTUAL]
 *         cupo:
 *           type: integer
 *           nullable: true
 *           description: Límite de colaboraciones del perfil, null si no tiene
 *         busquedaAbierta:
 *           type: boolean
 *           description: Si la búsqueda del perfil está abierta
 *         busquedaHasta:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: Fecha límite de la búsqueda del perfil, null si no tiene
 *         aceptaPostulaciones:
 *           type: boolean
 *           description: true si el proyecto está activo y la búsqueda del perfil está abierta y dentro de la fecha
 *         habilidadesRequeridas:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/habilidades_respuesta'
 *         habilidadesOpcionales:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/habilidades_respuesta'
 *     logros_respuesta:
 *       type: object
 *       properties:
 *         id:
 *           $ref: '#/components/schemas/id'
 *         descripcion:
 *           type: string
 *         porcentajeConcrecion:
 *           type: number
 *         fecha:
 *           type: string
 *           format: date-time
 *     proyectos_respuesta:
 *       type: object
 *       properties:
 *         id:
 *           $ref: '#/components/schemas/id'
 *         titulo:
 *           type: string
 *         descripcion:
 *           type: string
 *         estado:
 *           type: string
 *           enum: [ACTIVO, PAUSADO, CANCELADO, FINALIZADO]
 *         colectivoId:
 *           $ref: '#/components/schemas/id'
 *         colectivo:
 *           type: object
 *           nullable: true
 *           description: Resumen del colectivo dueño, para no tener que pedirlo aparte
 *           properties:
 *             id:
 *               $ref: '#/components/schemas/id'
 *             nombre:
 *               type: string
 *             ubicacion:
 *               type: object
 *               nullable: true
 *               description: null si el colectivo es de alcance nacional. Si el servicio de Geo no
 *                 está disponible, los nombres vienen en null y los ids se mantienen
 *               properties:
 *                 provincia:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     nombre:
 *                       type: string
 *                       nullable: true
 *                 municipio:
 *                   type: object
 *                   nullable: true
 *                   properties:
 *                     id:
 *                       type: string
 *                     nombre:
 *                       type: string
 *                       nullable: true
 *                 localidad:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                     nombre:
 *                       type: string
 *                       nullable: true
 *         enlaceSistema:
 *           type: string
 *           nullable: true
 *         enlaceCodigoFuente:
 *           type: string
 *           nullable: true
 *         aceptaPostulaciones:
 *           type: boolean
 *           description: true si el proyecto está activo y alguno de sus perfiles tiene la búsqueda
 *             abierta y dentro de la fecha (cada perfil dice la suya)
 *         porcentajeActual:
 *           type: number
 *           description: Porcentaje de concreción actual del proyecto
 *         pendientes:
 *           type: integer
 *           minimum: 0
 *           description: Postulaciones PENDIENTES esperando respuesta. Solo la ven el colectivo dueño
 *             en GET /colectivos/{id}/proyectos y GET /proyectos/{id} (0 si no tiene, nunca null);
 *             para cualquier otro, o sin sesión, el campo no existe
 *         perfiles:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/perfiles_respuesta'
 *         logros:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/logros_respuesta'
 *         colaboraciones:
 *           type: array
 *           description: Quiénes participan (ACEPTADA, ocupan el perfil) o participaron (FINALIZADA) del
 *             proyecto. Las anónimas figuran, pero sin decir quién las hizo. Las postulaciones
 *             pendientes, rechazadas o canceladas no son públicas.
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 $ref: '#/components/schemas/id'
 *               estado:
 *                 type: string
 *                 enum: [ACEPTADA, FINALIZADA]
 *               perfilId:
 *                 type: string
 *                 nullable: true
 *               anonima:
 *                 type: boolean
 *               colaboradora:
 *                 type: object
 *                 nullable: true
 *                 description: null si la contribución es anónima
 *                 properties:
 *                   id:
 *                     $ref: '#/components/schemas/id'
 *                   nombreVisible:
 *                     type: string
 *               fechaInicio:
 *                 type: string
 *                 format: date-time
 *                 nullable: true
 *               fechaFin:
 *                 type: string
 *                 format: date-time
 *                 nullable: true
 *     colaboradoras_respuesta:
 *       type: object
 *       description: >
 *         Los medios de contacto son privados: se informa su tipo y nunca su valor.
 *       properties:
 *         id:
 *           $ref: '#/components/schemas/id'
 *         nombre:
 *           type: string
 *           nullable: true
 *         apellido:
 *           type: string
 *           nullable: true
 *         nickname:
 *           type: string
 *           nullable: true
 *         nombreVisible:
 *           type: string
 *         cuentaGithub:
 *           type: string
 *           nullable: true
 *         cuentaGitlab:
 *           type: string
 *           nullable: true
 *         presentacion:
 *           type: string
 *           nullable: true
 *         aceptaMensajesInternos:
 *           type: boolean
 *         aceptaNotificacionesExternas:
 *           type: boolean
 *         medioPreferido:
 *           type: string
 *           nullable: true
 *           enum: [EMAIL, WHATSAPP, SMS]
 *         mediosDeContacto:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/colaboradoras_medio_de_contacto_respuesta'
 *         pronombres:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/colaboradoras_pronombres'
 *         habilidades:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/habilidades_respuesta'
 *         colaboraciones:
 *           type: array
 *           description: Su historial público, los proyectos en los que participa (ACEPTADA) o participó
 *             (FINALIZADA). Las colaboraciones anónimas no figuran acá, porque dirían quién las hizo; la
 *             colaboradora las ve en GET /colaboradoras/{id}/postulaciones.
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 $ref: '#/components/schemas/id'
 *               estado:
 *                 type: string
 *                 enum: [ACEPTADA, FINALIZADA]
 *               proyectoId:
 *                 $ref: '#/components/schemas/id'
 *               proyectoTitulo:
 *                 type: string
 *               perfilDescripcion:
 *                 type: string
 *                 nullable: true
 *               fechaInicio:
 *                 type: string
 *                 format: date-time
 *                 nullable: true
 *               fechaFin:
 *                 type: string
 *                 format: date-time
 *                 nullable: true
 *     contacto_respuesta:
 *       type: object
 *       description: Los datos de contacto completos, con el valor de cada medio. Solo para quien tiene
 *         acceso (ver GET /colaboradoras/{id}/contacto).
 *       properties:
 *         colaboradoraId:
 *           $ref: '#/components/schemas/id'
 *         nombreVisible:
 *           type: string
 *         medioPreferido:
 *           type: string
 *           enum: [EMAIL, WHATSAPP, SMS]
 *           nullable: true
 *         mediosDeContacto:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               tipo:
 *                 type: string
 *                 enum: [EMAIL, WHATSAPP, SMS]
 *               valor:
 *                 type: string
 *                 example: ana@mail.com
 *     colaboraciones_respuesta:
 *       type: object
 *       properties:
 *         id:
 *           $ref: '#/components/schemas/id'
 *         estado:
 *           type: string
 *           enum: [PENDIENTE, ACEPTADA, RECHAZADA, FINALIZADA, CANCELADA]
 *         fechaPostulacion:
 *           type: string
 *           format: date-time
 *         fechaInicio:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: Cuándo fue aceptada, null mientras no lo esté
 *         fechaFin:
 *           type: string
 *           format: date-time
 *           nullable: true
 *           description: Cuándo se rechazó, canceló o dio de baja, null si sigue en pie
 *         motivoBaja:
 *           type: string
 *           nullable: true
 *         bajaPor:
 *           type: string
 *           nullable: true
 *           enum: [COLECTIVO, COLABORADORA, CIERRE_DEL_PROYECTO]
 *           description: Quién cerró la colaboración. CIERRE_DEL_PROYECTO cuando se finalizó el
 *             proyecto, que deja FINALIZADAS las aceptadas y CANCELADAS las pendientes
 *         anonima:
 *           type: boolean
 *         proyecto:
 *           type: object
 *           properties:
 *             id:
 *               $ref: '#/components/schemas/id'
 *             titulo:
 *               type: string
 *             estado:
 *               type: string
 *               enum: [ACTIVO, PAUSADO, CANCELADO, FINALIZADO]
 *         perfil:
 *           type: object
 *           properties:
 *             id:
 *               $ref: '#/components/schemas/id'
 *             descripcion:
 *               type: string
 *             compromiso:
 *               $ref: '#/components/schemas/proyectos_compromiso'
 *             modalidades:
 *               type: array
 *               items:
 *                 type: string
 *                 enum: [GRATUITA, CON_INCENTIVO, CONTRATACION_EVENTUAL]
 *         colaboradora:
 *           type: object
 *           nullable: true
 *           description: null si la contribución es anónima
 *           properties:
 *             id:
 *               $ref: '#/components/schemas/id'
 *             nombreVisible:
 *               type: string
 *     postulaciones_colectivo_respuesta:
 *       description: Vista del colectivo dueño del proyecto. Siempre trae las habilidades y la
 *         presentación de la persona (postulante). Quién es (colaboradora) lo ve desde que se
 *         postula si la postulación no es anónima; si es anónima, colaboradora es null hasta
 *         aceptarla (y la sigue viendo después de la baja). En lo público, anonima oculta la
 *         identidad siempre.
 *       allOf:
 *       - $ref: '#/components/schemas/colaboraciones_respuesta'
 *       - type: object
 *         properties:
 *           colaboradora:
 *             type: object
 *             nullable: true
 *             description: null mientras la postulación no fue aceptada (PENDIENTE, RECHAZADA o
 *               CANCELADA); con valor si es ACEPTADA o FINALIZADA
 *             properties:
 *               id:
 *                 $ref: '#/components/schemas/id'
 *               nombreVisible:
 *                 type: string
 *           postulante:
 *             type: object
 *             description: Lo que el colectivo ve para evaluar, sin datos que identifiquen
 *             properties:
 *               habilidades:
 *                 type: array
 *                 items:
 *                   $ref: '#/components/schemas/habilidades_respuesta'
 *               presentacion:
 *                 type: string
 *                 nullable: true
 *     usuarios_respuesta:
 *       type: object
 *       description: Nunca incluye la contraseña. Solo uno de colectivoId y colaboradoraId tiene valor (ninguno si es ADMIN)
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           example: 3f6c2a0e-8a1b-4c55-9d7e-2b1f0c9a7e11
 *         email:
 *           type: string
 *           example: ana@mail.com
 *         rol:
 *           type: string
 *           enum: [COLECTIVO, COLABORADORA, ADMIN]
 *           example: COLABORADORA
 *         colectivoId:
 *           type: string
 *           nullable: true
 *           example: null
 *         colaboradoraId:
 *           type: string
 *           nullable: true
 *           example: 6ac69263c572246614386fa9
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
 *           example: 6ac69263-c572-4246-a614-386fb0000000
 *         colectivoId:
 *           type: string
 *           example: 6ac69263-c572-4246-a614-386fa8000000
 *         proyectoId:
 *           type: string
 *           example: 6ac69263-c572-4246-a614-386fa9000000
 *         perfilId:
 *           type: string
 *           nullable: true
 *           example: 6ac69263-c572-4246-a614-386fb1000000
 *         enviadoPorId:
 *           type: string
 *           nullable: true
 *           description: Usuario del colectivo que envió el mensaje (null en mensajes anteriores al login)
 *           example: 3f6c2a0e-8a1b-4c55-9d7e-2b1f0c9a7e11
 *         colectivo:
 *           type: object
 *           nullable: true
 *           description: Resumen del colectivo que envió el mensaje
 *           properties:
 *             id:
 *               type: string
 *             nombre:
 *               type: string
 *         proyecto:
 *           type: object
 *           nullable: true
 *           description: Resumen del proyecto desde el que se envió (null si ya no existe)
 *           properties:
 *             id:
 *               type: string
 *             titulo:
 *               type: string
 *         perfil:
 *           type: object
 *           nullable: true
 *           description: Resumen del perfil al que apunta el mensaje (null si no apunta a ninguno)
 *           properties:
 *             id:
 *               type: string
 *             descripcion:
 *               type: string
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
