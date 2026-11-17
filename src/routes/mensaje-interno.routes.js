import { Router } from 'express';
import * as mensajeController from '../controllers/mensaje-interno.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';
import { esLaColaboradora, requiereRol } from '../middlewares/autorizacion.js';
import { Rol } from '../domain/usuario/rol.js';

// mergeParams: el :id de la colaboradora viene de la ruta padre (/colaboradoras/:id/mensajes)
const router = Router({ mergeParams: true });

/**
 * @openapi
 * /colaboradoras/{id}/mensajes:
 *   get:
 *     tags:
 *     - Mensajes
 *     summary: Lista la bandeja de mensajes internos de una colaboradora
 *     description: Requiere sesión de la colaboradora misma. Devuelve los resultados paginados con
 *       pagina y limite (por defecto, la primera página de 10, del más nuevo al más viejo; con
 *       orden=antiguos, al revés), junto con el total de mensajes y de páginas.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - name: leido
 *       in: query
 *       required: false
 *       description: Si se indica, filtra por mensajes leídos (true) o sin leer (false)
 *       schema:
 *         type: string
 *         enum:
 *         - 'true'
 *         - 'false'
 *     - $ref: '#/components/parameters/pagina'
 *     - $ref: '#/components/parameters/limite'
 *     - $ref: '#/components/parameters/orden'
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Mensajes de la colaboradora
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
 *                       $ref: '#/components/schemas/mensajes_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         description: No existe la colaboradora
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   post:
 *     tags:
 *     - Mensajes
 *     summary: Envía un mensaje interno a una colaboradora
 *     description: Requiere login con rol COLECTIVO. El remitente es el usuario logueado, que
 *       tiene que ser una cuenta
 *       del colectivo dueño del proyecto indicado (queda registrado en enviadoPorId). La colaboradora tiene que
 *       haber aceptado recibir mensajes internos. Si además aceptó notificaciones externas, el mensaje
 *       se replica por su medio de contacto preferido y, si ese envío falla, por los demás medios que
 *       tenga registrados, de a uno. El mensaje interno se guarda aunque fallen todos; el resultado
 *       queda en envioExterno.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/mensajes_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 proyectoId: 6ac69263-c572-4246-a614-386fa9000000
 *                 perfilId: 6ac69263-c572-4246-a614-386fb1000000
 *                 contenido: Hola, tu perfil encaja con lo que buscamos. ¿Te interesa sumarte?
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       201:
 *         description: Mensaje enviado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/mensajes_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         description: El usuario logueado no tiene rol COLECTIVO, o no es del colectivo dueño del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       404:
 *         description: No existe la colaboradora
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       409:
 *         description: El proyecto está finalizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       422:
 *         description: El proyecto o el perfil del body no existen, la colaboradora no aceptó recibir
 *           mensajes internos, o aceptó notificaciones externas pero no tiene medios de contacto registrados
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /colaboradoras/{id}/mensajes/no-leidos:
 *   get:
 *     tags:
 *     - Mensajes
 *     summary: Cuenta los mensajes sin leer de una colaboradora
 *     description: Requiere sesión de la colaboradora misma. Devuelve solo la cantidad, sin traer
 *       los mensajes (para el contador de la cabecera). Es el mismo número que el total de
 *       GET /colaboradoras/{id}/mensajes?leido=false. No admite parámetros de query.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Cantidad de mensajes sin leer
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/mensajes_no_leidos_respuesta'
 *       400:
 *         description: Se envió algún parámetro de query (este endpoint no admite ninguno)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         description: No existe la colaboradora
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /colaboradoras/{id}/mensajes/{mensajeId}:
 *   patch:
 *     tags:
 *     - Mensajes
 *     summary: Marca un mensaje como leído o como no leído
 *     description: Requiere sesión de la colaboradora misma. Con leido true lo marca como leído y con
 *       false lo vuelve a dejar sin leer. Repetir el mismo valor no es un error, responde 200.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/mensajeId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/mensajes_leido_body'
 *           examples:
 *             leido:
 *               summary: Marcar como leído
 *               value:
 *                 leido: true
 *             noLeido:
 *               summary: Marcar como no leído
 *               value:
 *                 leido: false
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Mensaje con el leido pedido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/mensajes_respuesta'
 *       400:
 *         description: 'Id inválido, o body que no es { "leido": true } ni { "leido": false }
 *           (falta leido, no es booleano o trae otros campos)'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         description: No existe el mensaje, o no es de esta colaboradora
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 */
router
  .route('/')
  .get(esLaColaboradora, mensajeController.listar)
  .post(requiereRol(Rol.COLECTIVO), mensajeController.enviar)
  .all(metodoNoPermitido);
// Antes de /:mensajeId: si no, el .all(metodoNoPermitido) de esa ruta respondería 405
router
  .route('/no-leidos')
  .get(esLaColaboradora, mensajeController.contarNoLeidos)
  .all(metodoNoPermitido);
router
  .route('/:mensajeId')
  .patch(esLaColaboradora, mensajeController.actualizarLeido)
  .all(metodoNoPermitido);

export default router;
