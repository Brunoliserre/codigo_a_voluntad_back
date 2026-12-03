import { Router } from 'express';
import * as colaboradoraController from '../controllers/colaboradora.controller.js';
import * as colaboracionController from '../controllers/colaboracion.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';
import { esLaColaboradora, requiereRol, requiereSesion } from '../middlewares/autorizacion.js';
import { Rol } from '../domain/usuario/rol.js';

const router = Router();

/**
 * @openapi
 * /colaboradoras:
 *   get:
 *     tags:
 *     - Colaboradoras
 *     summary: Lista las colaboradoras, opcionalmente filtradas por habilidades, texto y si aceptan mensajes
 *     description: Devuelve los resultados paginados con pagina y limite (por defecto, la primera
 *       página de 10, de lo más nuevo a lo más viejo; con orden=antiguos, al revés), junto con el total
 *       de resultados y de páginas.
 *       Para buscar candidatas para un perfil se envían los códigos de sus habilidades requeridas,
 *       y se devuelven las que tienen al menos una. Un código inexistente no es error, no coincide
 *       con nada.
 *     parameters:
 *     - $ref: '#/components/parameters/q'
 *     - name: habilidades
 *       in: query
 *       description: Lista JSON de códigos de habilidad
 *       schema:
 *         type: string
 *       example: '["desarrollo_web_react","desarrollo_backend_node"]'
 *     - name: aceptaMensajes
 *       in: query
 *       description: true devuelve las que aceptan mensajes internos; false, las que no. Sin el
 *         parámetro no se filtra
 *       schema:
 *         type: string
 *         enum: ['true', 'false']
 *     - $ref: '#/components/parameters/pagina'
 *     - $ref: '#/components/parameters/limite'
 *     - $ref: '#/components/parameters/orden'
 *     responses:
 *       200:
 *         description: Listado de colaboradoras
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
 *                       $ref: '#/components/schemas/colaboradoras_respuesta'
 *       400:
 *         description: El filtro habilidades no es una lista JSON de textos, la paginación no es un
 *           número válido, o hay parámetros desconocidos
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   post:
 *     tags:
 *     - Colaboradoras
 *     summary: Registra una nueva colaboradora
 *     description: Requiere sesión con rol ADMIN. El alta normal es POST /auth/registro, que crea
 *       el perfil y la cuenta. Los habilidadIds que no corresponden a ninguna habilidad se ignoran.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/colaboradoras_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 nickname: superDev123
 *                 presentacion: Desarrollo backend con Node
 *                 mediosDeContacto:
 *                 - tipo: EMAIL
 *                   valor: superdev@mail.com
 *                 aceptaMensajesInternos: true
 *                 aceptaNotificacionesExternas: true
 *                 medioPreferido: EMAIL
 *                 pronombres:
 *                 - pronombre: ELLA
 *                 habilidadIds:
 *                 - 6ac69263-c572-4246-a614-386fd3000000
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       201:
 *         description: Colaboradora registrada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/colaboradoras_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /colaboradoras/{id}:
 *   get:
 *     tags:
 *     - Colaboradoras
 *     summary: Obtiene una colaboradora por id
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Colaboradora encontrada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/colaboradoras_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   patch:
 *     tags:
 *     - Colaboradoras
 *     summary: Actualiza el perfil de la colaboradora
 *     description: Requiere sesión de la colaboradora misma. Solo se cambian los campos enviados;
 *       los textos con null se borran y las listas (medios, pronombres, habilidades) se reemplazan
 *       enteras. Las reglas del alta se validan sobre el resultado - tiene que quedar un nickname o
 *       nombre y apellido, aceptar notificaciones externas exige aceptar mensajes internos y tener
 *       al menos un medio de contacto, y el medio preferido tiene que ser de un tipo registrado.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/colaboradoras_actualizar_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 presentacion: Desarrolladora backend con ganas de ayudar
 *                 aceptaNotificacionesExternas: true
 *                 medioPreferido: WHATSAPP
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Colaboradora actualizada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/colaboradoras_respuesta'
 *       400:
 *         description: Body vacío, con campos desconocidos o con tipos inválidos, id mal formado o
 *           habilidades inexistentes
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       422:
 *         description: El estado resultante es inconsistente (sin nickname ni nombre y apellido,
 *           notificaciones externas sin mensajes internos o sin medios de contacto, o medio preferido
 *           de un tipo no registrado)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 */
router
  .route('/')
  .get(colaboradoraController.listar)
  // Una colaboradora nueva se da de alta con POST /auth/registro, que crea el perfil y la cuenta
  // juntos. Esta ruta queda para la carga administrativa: sin cuenta, nadie podría editarla
  .post(requiereRol(Rol.ADMIN), colaboradoraController.crear)
  .all(metodoNoPermitido);
router
  .route('/:id')
  .get(colaboradoraController.obtener)
  .patch(esLaColaboradora, colaboradoraController.actualizar)
  .all(metodoNoPermitido);

// Datos de contacto: un recurso aparte del perfil, porque el perfil es público y el contacto no
/**
 * @openapi
 * /colaboradoras/{id}/contacto:
 *   get:
 *     tags:
 *     - Colaboradoras
 *     summary: Obtiene los datos de contacto de una colaboradora
 *     description: El perfil (GET /colaboradoras/{id}) es público y solo muestra el tipo de cada
 *       medio; acá viene también su valor. Lo puede ver la propia colaboradora o el colectivo dueño de
 *       un proyecto en el que ella tiene una postulación ACEPTADA, mientras el proyecto no esté
 *       finalizado. Mientras está pendiente todavía no, y después de una baja (FINALIZADA) o del fin
 *       del proyecto ya no. Otra colaboradora, un colectivo sin acceso o un admin reciben 403.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Datos de contacto de la colaboradora
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/contacto_respuesta'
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
 */
router
  .route('/:id/contacto')
  .get(requiereSesion, colaboradoraController.obtenerContacto)
  .all(metodoNoPermitido);

// Rutas de postulaciones de la colaboradora
/**
 * @openapi
 * /colaboradoras/{id}/postulaciones:
 *   get:
 *     tags:
 *     - Postulaciones
 *     summary: Lista las postulaciones de una colaboradora
 *     description: Requiere sesión de la propia colaboradora. Incluye todas, en cualquier estado.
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
 *         description: Postulaciones de la colaboradora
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
 *                       $ref: '#/components/schemas/colaboraciones_respuesta'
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
 * /colaboradoras/{id}/postulaciones/{postulacionId}:
 *   patch:
 *     tags:
 *     - Postulaciones
 *     summary: Cambia el estado de una postulación propia
 *     description: Requiere sesión de la propia colaboradora. CANCELADA retira una postulación
 *       pendiente y permite volver a postularse. FINALIZADA es la desanotación de una aceptada,
 *       desde su lado, y alcanza a todo el proyecto, con las mismas consecuencias que la baja
 *       del colectivo.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/postulacionId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/postulaciones_cambio_colaboradora_body'
 *           examples:
 *             cancelar:
 *               summary: Cancelar una postulación pendiente
 *               value:
 *                 estado: CANCELADA
 *             desanotarse:
 *               summary: Desanotarse de un proyecto donde fue aceptada
 *               value:
 *                 estado: FINALIZADA
 *                 motivo: No me da el tiempo
 *             invalidoAceptada:
 *               summary: La colaboradora no puede aceptarse a sí misma (400)
 *               value:
 *                 estado: ACEPTADA
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Postulación actualizada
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
 *         description: No existe la colaboradora, o la postulación entre las suyas
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       409:
 *         description: La postulación no está en un estado que admita el cambio, o el proyecto
 *           está finalizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 */
router
  .route('/:id/postulaciones')
  .get(esLaColaboradora, colaboracionController.listarDeLaColaboradora)
  .all(metodoNoPermitido);
router
  .route('/:id/postulaciones/:postulacionId')
  .patch(esLaColaboradora, colaboracionController.resolverPropia)
  .all(metodoNoPermitido);

export default router;
