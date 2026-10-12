import { Router } from 'express';
import * as habilidadController from '../controllers/habilidad.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';

const router = Router();

/**
 * @openapi
 * /habilidades:
 *   get:
 *     tags: [Habilidades]
 *     summary: Lista todas las habilidades
 *     responses:
 *       200:
 *         description: Listado de habilidades
 *   post:
 *     tags: [Habilidades]
 *     summary: Crea una nueva habilidad
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/habilidades_body'
 *     responses:
 *       201:
 *         description: Habilidad creada exitosamente
 *       400:
 *         description: Faltan datos requeridos
 *
 * /habilidades/{id}:
 *   get:
 *     tags: [Habilidades]
 *     summary: Obtiene una habilidad por id
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Habilidad encontrada
 *       404:
 *         description: No existe la habilidad
 */
router
  .route('/')
  .get(habilidadController.listar)
  .post(habilidadController.crear)
  .all(metodoNoPermitido);
router.route('/:id').get(habilidadController.obtener).all(metodoNoPermitido);

export default router;
