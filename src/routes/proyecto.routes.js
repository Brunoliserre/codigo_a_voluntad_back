import { Router } from 'express';
import * as proyectoController from '../controllers/proyecto.controller.js';
import * as colaboracionController from '../controllers/colaboracion.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';
import { esDuenoDelProyecto, requiereRol } from '../middlewares/autorizacion.js';
import { Rol } from '../domain/usuario/rol.js';

const router = Router();

/**
 * @openapi
 * /proyectos:
 *   get:
 *     tags:
 *     - Proyectos
 *     summary: Lista los proyectos, opcionalmente filtrados por texto, habilidades, estado y búsqueda
 *     description: Devuelve los resultados paginados con pagina y limite (por defecto, la primera
 *       página de 10, de lo más nuevo a lo más viejo; con orden=antiguos, al revés), junto con el total
 *       de resultados y de páginas. Para buscar proyectos para una colaboradora se envían los códigos de sus habilidades, y se
 *       devuelven los que requieren al menos una en algún perfil. Un código inexistente no es error,
 *       no coincide con nada.
 *     parameters:
 *     - $ref: '#/components/parameters/q'
 *     - name: habilidades
 *       in: query
 *       description: Lista JSON de códigos de habilidad
 *       schema:
 *         type: string
 *       example: '["desarrollo_web_react"]'
 *     - name: estado
 *       in: query
 *       schema:
 *         type: string
 *         enum: [ACTIVO, PAUSADO, CANCELADO, FINALIZADO]
 *     - name: aceptaPostulaciones
 *       in: query
 *       description: true devuelve los activos con algún perfil con la búsqueda abierta y en fecha
 *         a hoy; false, el resto (finalizados, o sin ningún perfil buscando)
 *       schema:
 *         type: string
 *         enum: ['true', 'false']
 *     - name: provincia
 *       in: query
 *       description: Id de la provincia (el de GET /provincias). Devuelve los proyectos de colectivos
 *         de esa provincia y los de alcance nacional, que actúan en todas. Una provincia sin
 *         colectivos propios devuelve solo los nacionales.
 *       schema:
 *         type: string
 *       example: '14'
 *     - $ref: '#/components/parameters/pagina'
 *     - $ref: '#/components/parameters/limite'
 *     - $ref: '#/components/parameters/ordenProyectos'
 *     responses:
 *       200:
 *         description: Listado de proyectos
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *               - $ref: '#/components/schemas/pagina_respuesta'
 *               - type: object
 *                 properties:
 *                   resultados:
 *                     type: array
 *                     items:
 *                       $ref: '#/components/schemas/proyectos_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   post:
 *     tags:
 *     - Proyectos
 *     summary: Crea un nuevo proyecto con al menos un perfil
 *     description: Requiere sesión con rol COLECTIVO. El proyecto queda a nombre del colectivo
 *       logueado. Los ids de habilidades de los perfiles que no corresponden a ninguna habilidad se
 *       ignoran.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/proyectos_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 titulo: Sitio web institucional
 *                 descripcion: Necesitamos una web para difundir la causa
 *                 perfiles:
 *                 - descripcion: Tester
 *                   compromiso:
 *                     unidad: HORAS_MENSUALES
 *                     cantidad: 5
 *                   modalidades:
 *                   - GRATUITA
 *                   habilidadesRequeridasIds:
 *                   - 6ac69263-c572-4246-a614-386fd3000000
 *                   habilidadesOpcionalesIds: []
 *                   cupo: 2
 *                   busquedaAbierta: true
 *                   busquedaHasta: "2026-12-31T23:59:59Z"
 *                 enlaceSistema: https://sitio.example.org
 *                 enlaceCodigoFuente: https://github.com/colectivo/sitio
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       201:
 *         description: Proyecto creado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/proyectos_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       422:
 *         $ref: '#/components/responses/ReferenciaInexistente'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /proyectos/{id}:
 *   get:
 *     tags:
 *     - Proyectos
 *     summary: Obtiene un proyecto por id
 *     description: Público. Si lo pide el colectivo dueño, trae además pendientes (las postulaciones
 *       que esperan su respuesta); para los demás ese campo no existe.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Proyecto encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/proyectos_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   patch:
 *     tags:
 *     - Proyectos
 *     summary: Actualiza los datos de un proyecto o lo finaliza
 *     description: Requiere sesión del colectivo dueño del proyecto. Solo se cambian los campos
 *       enviados; los enlaces con null se borran. La búsqueda de colaboraciones no se cambia desde
 *       el proyecto, porque es de cada perfil (PATCH /proyectos/{id}/perfiles/{perfilId}). Con
 *       estado FINALIZADO el proyecto se finaliza, y se puede hacer en el mismo
 *       pedido que una edición. Al finalizarlo, lo que seguía en pie se cierra con bajaPor
 *       CIERRE_DEL_PROYECTO. Las postulaciones aceptadas quedan FINALIZADAS, figuran como
 *       participación y el colectivo pierde el acceso al contacto. Las pendientes quedan
 *       CANCELADAS. Un proyecto finalizado ya no se puede modificar ni recibe nuevas
 *       colaboraciones. Volver a finalizarlo, con solo estado FINALIZADO en el body, responde 200 y
 *       cierra lo que haya quedado en pie si un cierre anterior quedó a medias; con cualquier otro
 *       cambio responde 409.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/proyectos_actualizar_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 estado: FINALIZADO
 *             editar:
 *               summary: Editar el título y borrar un enlace
 *               value:
 *                 titulo: Sitio web del comedor
 *                 enlaceCodigoFuente: null
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Proyecto actualizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/proyectos_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       409:
 *         description: El proyecto está finalizado y no se puede modificar, otro pedido lo guardó
 *           mientras se procesaba este, o sus colaboraciones cambiaron mientras se cerraban (el
 *           proyecto ya quedó finalizado y volver a finalizarlo completa el cierre)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /proyectos/{id}/perfiles:
 *   get:
 *     tags:
 *     - Perfiles
 *     summary: Lista los perfiles de un proyecto
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Perfiles del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/perfiles_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   post:
 *     tags:
 *     - Perfiles
 *     summary: Agrega un perfil a un proyecto
 *     description: Requiere sesión del colectivo dueño del proyecto.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/perfiles_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 descripcion: Tester
 *                 compromiso:
 *                   unidad: HORAS_MENSUALES
 *                   cantidad: 5
 *                 modalidades:
 *                 - GRATUITA
 *                 habilidadesRequeridasIds:
 *                 - 6ac69263-c572-4246-a614-386fd3000000
 *                 habilidadesOpcionalesIds: []
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       201:
 *         description: Perfil agregado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/perfiles_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       409:
 *         description: El proyecto está finalizado, u otro pedido lo guardó mientras se procesaba
 *           este
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /proyectos/{id}/perfiles/{perfilId}:
 *   get:
 *     tags:
 *     - Perfiles
 *     summary: Obtiene un perfil de un proyecto
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/perfilId'
 *     responses:
 *       200:
 *         description: Perfil encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/perfiles_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         description: No existe el proyecto, o el perfil dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   patch:
 *     tags:
 *     - Perfiles
 *     summary: Actualiza un perfil de un proyecto
 *     description: Requiere sesión del colectivo dueño del proyecto. Solo se cambian los campos
 *       enviados, con las mismas reglas que al crear el perfil.
 *       El compromiso, las modalidades y las listas de habilidades se reemplazan enteros. No se puede
 *       editar un perfil de un proyecto finalizado.
 *       La búsqueda es de cada perfil. busquedaAbierta la abre o la cierra y busquedaHasta cambia su
 *       fecha de cierre (null la deja sin fecha); cambiar solo la fecha no abre una búsqueda cerrada.
 *       Si la búsqueda queda abierta con una fecha que ya pasó responde 422.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/perfilId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/perfiles_cambios_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 descripcion: Tester E2E
 *                 compromiso:
 *                   unidad: HORAS_SEMANALES
 *                   cantidad: 4
 *             busqueda:
 *               summary: Reabrir la búsqueda del perfil hasta fin de año
 *               value:
 *                 busquedaAbierta: true
 *                 busquedaHasta: '2099-12-31T23:59:59Z'
 *             invalidoVacio:
 *               summary: Body sin campos (400)
 *               value: {}
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Perfil actualizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/perfiles_respuesta'
 *       400:
 *         description: Body vacío, con campos desconocidos o con valores inválidos, alguna habilidad
 *           inexistente, o id mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         description: No existe el proyecto, o el perfil dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       409:
 *         description: El proyecto está finalizado, u otro pedido lo guardó mientras se procesaba
 *           este
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       422:
 *         description: La búsqueda quedaría abierta con una fecha de cierre que ya pasó
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   delete:
 *     tags:
 *     - Perfiles
 *     summary: Quita un perfil de un proyecto
 *     description: Requiere sesión del colectivo dueño del proyecto. No se puede quitar un perfil
 *       que tenga colaboraciones. No valida que quede al menos
 *       un perfil.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/perfilId'
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       204:
 *         description: Perfil quitado
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         description: No existe el proyecto, o el perfil dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       409:
 *         description: El perfil tiene colaboraciones registradas, u otro pedido guardó el proyecto
 *           mientras se procesaba este
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /proyectos/{id}/logros:
 *   get:
 *     tags:
 *     - Logros
 *     summary: Lista los logros de un proyecto
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Logros del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/logros_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   post:
 *     tags:
 *     - Logros
 *     summary: Carga un logro en un proyecto
 *     description: Requiere sesión del colectivo dueño del proyecto. No valida que el proyecto
 *       esté activo.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/logros_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 descripcion: Primer prototipo funcionando
 *                 porcentajeConcrecion: 30
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       201:
 *         description: Logro cargado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/logros_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       409:
 *         $ref: '#/components/responses/ProyectoModificado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /proyectos/{id}/logros/{logroId}:
 *   get:
 *     tags:
 *     - Logros
 *     summary: Obtiene un logro de un proyecto
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/logroId'
 *     responses:
 *       200:
 *         description: Logro encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/logros_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         description: No existe el proyecto, o el logro dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   patch:
 *     tags:
 *     - Logros
 *     summary: Actualiza un logro de un proyecto
 *     description: Requiere sesión del colectivo dueño del proyecto. Solo se cambian los campos
 *       enviados, con las mismas reglas que al cargar el logro.
 *       Igual que la carga, no valida que el proyecto esté activo.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/logroId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/logros_cambios_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 porcentajeConcrecion: 45
 *             invalidoPorcentaje:
 *               summary: Porcentaje mayor a 100 (400)
 *               value:
 *                 porcentajeConcrecion: 120
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Logro actualizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/logros_respuesta'
 *       400:
 *         description: Body vacío, con campos desconocidos o con valores inválidos, o id mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         description: No existe el proyecto, o el logro dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       409:
 *         $ref: '#/components/responses/ProyectoModificado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   delete:
 *     tags:
 *     - Logros
 *     summary: Quita un logro de un proyecto
 *     description: Requiere sesión del colectivo dueño del proyecto.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/logroId'
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       204:
 *         description: Logro quitado
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         description: No existe el proyecto, o el logro dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       409:
 *         $ref: '#/components/responses/ProyectoModificado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 */
router
  .route('/')
  .get(proyectoController.listar)
  .post(requiereRol(Rol.COLECTIVO), proyectoController.crear)
  .all(metodoNoPermitido);
router
  .route('/:id')
  .get(proyectoController.obtener)
  .patch(esDuenoDelProyecto, proyectoController.actualizar)
  .all(metodoNoPermitido);

// Rutas de perfiles
router
  .route('/:id/perfiles')
  .get(proyectoController.listarPerfiles)
  .post(esDuenoDelProyecto, proyectoController.agregarPerfil)
  .all(metodoNoPermitido);
router
  .route('/:id/perfiles/:perfilId')
  .get(proyectoController.obtenerPerfil)
  .patch(esDuenoDelProyecto, proyectoController.actualizarPerfil)
  .delete(esDuenoDelProyecto, proyectoController.eliminarPerfil)
  .all(metodoNoPermitido);

// Rutas de logros
router
  .route('/:id/logros')
  .get(proyectoController.listarLogros)
  .post(esDuenoDelProyecto, proyectoController.agregarLogro)
  .all(metodoNoPermitido);
router
  .route('/:id/logros/:logroId')
  .get(proyectoController.obtenerLogro)
  .patch(esDuenoDelProyecto, proyectoController.actualizarLogro)
  .delete(esDuenoDelProyecto, proyectoController.eliminarLogro)
  .all(metodoNoPermitido);

// Rutas de postulaciones
/**
 * @openapi
 * /proyectos/{id}/postulaciones:
 *   get:
 *     tags:
 *     - Postulaciones
 *     summary: Lista las postulaciones de un proyecto
 *     description: Requiere sesión del colectivo dueño del proyecto. Incluye todas, en cualquier
 *       estado. Cada una trae las habilidades y la presentación de la persona
 *       (postulante). Quién es (colaboradora) se ve desde el principio si no es anónima; si es
 *       anónima, recién al aceptarla.
 *       Se pagina con pagina y limite (por defecto, la primera página de 10, de la más nueva a la
 *       más vieja; con orden=antiguos, al revés).
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/pagina'
 *     - $ref: '#/components/parameters/limite'
 *     - $ref: '#/components/parameters/orden'
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Postulaciones del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *               - $ref: '#/components/schemas/pagina_respuesta'
 *               - type: object
 *                 properties:
 *                   resultados:
 *                     type: array
 *                     items:
 *                       $ref: '#/components/schemas/postulaciones_colectivo_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   post:
 *     tags:
 *     - Postulaciones
 *     summary: Se postula a un perfil del proyecto
 *     description: Requiere sesión de una colaboradora, que es quien se postula. La postulación
 *       nace PENDIENTE hasta que el colectivo la resuelva. No se puede postular si el proyecto
 *       no recibe postulaciones (finalizado, pausado, cancelado, búsqueda cerrada o vencida), si
 *       no cubre las habilidades requeridas del perfil, si ya tiene una postulación en curso para
 *       ese perfil o si fue rechazada o dada de baja en el proyecto.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/postulaciones_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 perfilId: 6ac69263-c572-4246-a614-386fb1000000
 *                 anonima: false
 *             invalidoSinPerfil:
 *               summary: Falta el perfil (400)
 *               value: {}
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       201:
 *         description: Postulación creada, en estado PENDIENTE
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/colaboraciones_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       409:
 *         description: El proyecto no recibe postulaciones, o la colaboradora ya tiene una en
 *           curso para el perfil, o fue rechazada o dada de baja del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       422:
 *         description: La colaboradora no cubre las habilidades requeridas del perfil, o el
 *           perfil no pertenece al proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /proyectos/{id}/postulaciones/{postulacionId}:
 *   patch:
 *     tags:
 *     - Postulaciones
 *     summary: Cambia el estado de una postulación del proyecto
 *     description: Requiere sesión del colectivo dueño del proyecto. ACEPTADA respeta el cupo del
 *       perfil. FINALIZADA da de baja a la persona de todo el proyecto, libera el cupo, le quita el
 *       acceso al contacto, cancela sus otras postulaciones pendientes y le impide volver a
 *       postularse. Rechazar y dar de baja también son permanentes.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/postulacionId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/postulaciones_cambio_colectivo_body'
 *           examples:
 *             aceptar:
 *               summary: Aceptar una postulación pendiente
 *               value:
 *                 estado: ACEPTADA
 *             rechazar:
 *               summary: Rechazar una postulación pendiente
 *               value:
 *                 estado: RECHAZADA
 *             baja:
 *               summary: Dar de baja a una colaboradora aceptada
 *               value:
 *                 estado: FINALIZADA
 *                 motivo: Dejó de responder los mensajes
 *             invalidoCancelada:
 *               summary: El colectivo no puede cancelar (400)
 *               value:
 *                 estado: CANCELADA
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Postulación actualizada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/postulaciones_colectivo_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         description: No existe el proyecto, o la postulación dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       409:
 *         description: El perfil ya completó su cupo, la postulación no está en un estado que
 *           admita el cambio, o el proyecto está finalizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 */
router
  .route('/:id/postulaciones')
  .get(esDuenoDelProyecto, colaboracionController.listarDelProyecto)
  .post(requiereRol(Rol.COLABORADORA), colaboracionController.postular)
  .all(metodoNoPermitido);
router
  .route('/:id/postulaciones/:postulacionId')
  .patch(esDuenoDelProyecto, colaboracionController.resolverDelProyecto)
  .all(metodoNoPermitido);

export default router;
