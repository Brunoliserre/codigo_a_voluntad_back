import { Router } from 'express';
import * as colaboracionController from '../controllers/colaboracion.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';

const router = Router();

/**
 * @openapi
 * /colaboraciones:
 *   get:
 *     tags: [Colaboraciones]
 *     summary: Lista todas las colaboraciones
 *     responses:
 *       200:
 *         description: Listado de colaboraciones
 *   post:
 *     tags: [Colaboraciones]
 *     summary: Anota una colaboradora a un proyecto
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/colaboraciones_body'
 *     responses:
 *       201:
 *         description: Colaboración creada exitosamente
 *       400:
 *         description: Error de validación (ej. habilidades incompatibles o proyecto finalizado)
 *
 * /colaboraciones/{id}:
 *   get:
 *     tags: [Colaboraciones]
 *     summary: Obtiene una colaboración por id
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Colaboración encontrada
 *       404:
 *         description: No existe la colaboración
 */
router
  .route('/')
  .get(colaboracionController.listar)
  .post(colaboracionController.crear)
  .all(metodoNoPermitido);
router.route('/:id').get(colaboracionController.obtener).all(metodoNoPermitido);

export default router;
