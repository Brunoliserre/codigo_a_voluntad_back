import { Router } from 'express';
import * as colaboradoraController from '../controllers/colaboradora.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';

const router = Router();

/**
 * @openapi
 * /colaboradoras:
 *   get:
 *     tags: [Colaboradoras]
 *     summary: Lista todas las colaboradoras
 *     responses:
 *       200:
 *         description: Listado de colaboradoras
 *   post:
 *     tags: [Colaboradoras]
 *     summary: Registra una nueva colaboradora
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/colaboradoras_body'
 *     responses:
 *       201:
 *         description: Colaboradora creada
 *       400:
 *         description: Faltan datos requeridos
 *
 * /colaboradoras/{id}:
 *   get:
 *     tags: [Colaboradoras]
 *     summary: Obtiene una colaboradora por id
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Colaboradora encontrada
 *       404:
 *         description: No existe la colaboradora
 *   patch:
 *     tags: [Colaboradoras]
 *     summary: Actualiza los consentimientos de contacto y el medio preferido
 *     description: >
 *       Solo se cambian los campos enviados. Aceptar notificaciones externas exige aceptar
 *       mensajes internos y tener al menos un medio de contacto registrado. El medio preferido
 *       tiene que ser de un tipo registrado; con null se borra.
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *           pattern: '^[0-9a-fA-F]{24}$'
 *         example: 6ac69263c572246614386fa9
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/colaboradoras_preferencias_body'
 *     responses:
 *       200:
 *         description: Colaboradora actualizada
 *       400:
 *         description: Body vacío, con campos desconocidos o con tipos inválidos
 *       404:
 *         description: No existe la colaboradora
 *       422:
 *         description: >
 *           El estado resultante es inconsistente (notificaciones externas sin mensajes
 *           internos, sin medios de contacto, o medio preferido de un tipo no registrado)
 */
router
  .route('/')
  .get(colaboradoraController.listar)
  .post(colaboradoraController.crear)
  .all(metodoNoPermitido);
router
  .route('/:id')
  .get(colaboradoraController.obtener)
  .patch(colaboradoraController.actualizar)
  .all(metodoNoPermitido);

export default router;
