import { Router } from 'express';
import * as mensajeController from '../controllers/mensaje-interno.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';

// mergeParams: el :id de la colaboradora viene de la ruta padre (/colaboradoras/:id/mensajes)
const router = Router({ mergeParams: true });

/**
 * @openapi
 * /colaboradoras/{id}/mensajes:
 *   get:
 *     tags: [Mensajes]
 *     summary: Lista la bandeja de mensajes internos de una colaboradora
 *     description: Del más nuevo al más viejo.
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Id de la colaboradora
 *         schema:
 *           type: string
 *           pattern: '^[0-9a-fA-F]{24}$'
 *         example: 6ac69263c572246614386fa9
 *       - name: leido
 *         in: query
 *         required: false
 *         description: Si se indica, filtra por mensajes leídos (true) o sin leer (false)
 *         schema:
 *           type: string
 *           enum: ['true', 'false']
 *     responses:
 *       200:
 *         description: Mensajes de la colaboradora
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/mensajes_respuesta'
 *       400:
 *         description: Id o filtro inválido
 *       404:
 *         description: No existe la colaboradora
 *   post:
 *     tags: [Mensajes]
 *     summary: Envía un mensaje interno a una colaboradora
 *     description: >
 *       El remitente es el colectivo dueño del proyecto indicado. La colaboradora tiene que
 *       haber aceptado recibir mensajes internos. Si además aceptó notificaciones externas, el
 *       mensaje se replica por su medio de contacto preferido y, si ese envío falla, por los
 *       demás medios que tenga registrados, de a uno. El mensaje interno se guarda aunque fallen
 *       todos; el resultado queda en envioExterno.
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Id de la colaboradora destinataria
 *         schema:
 *           type: string
 *           pattern: '^[0-9a-fA-F]{24}$'
 *         example: 6ac69263c572246614386fa9
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/mensajes_body'
 *     responses:
 *       201:
 *         description: Mensaje enviado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/mensajes_respuesta'
 *       400:
 *         description: Datos inválidos (campos faltantes o desconocidos, id mal formado, contenido vacío o de más de 1000 caracteres)
 *       404:
 *         description: No existe la colaboradora, el proyecto o el perfil dentro del proyecto
 *       409:
 *         description: El proyecto está finalizado
 *       422:
 *         description: >
 *           La colaboradora no aceptó recibir mensajes internos, o aceptó notificaciones
 *           externas pero no tiene medios de contacto registrados
 *
 * /colaboradoras/{id}/mensajes/{mensajeId}:
 *   patch:
 *     tags: [Mensajes]
 *     summary: Marca un mensaje como leído
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         description: Id de la colaboradora
 *         schema:
 *           type: string
 *           pattern: '^[0-9a-fA-F]{24}$'
 *         example: 6ac69263c572246614386fa9
 *       - name: mensajeId
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *           pattern: '^[0-9a-fA-F]{24}$'
 *         example: 6ac69263c572246614386fb0
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/mensajes_leido_body'
 *     responses:
 *       200:
 *         description: Mensaje marcado como leído
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/mensajes_respuesta'
 *       400:
 *         description: 'Id inválido o body distinto de { "leido": true }'
 *       404:
 *         description: No existe el mensaje, o no es de esta colaboradora
 */
router
  .route('/')
  .get(mensajeController.listar)
  .post(mensajeController.enviar)
  .all(metodoNoPermitido);
router.route('/:mensajeId').patch(mensajeController.marcarLeido).all(metodoNoPermitido);

export default router;
