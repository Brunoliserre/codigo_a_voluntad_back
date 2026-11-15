import { Router } from 'express';
import * as cifrasController from '../controllers/cifras.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';

const router = Router();

/**
 * @openapi
 * /cifras:
 *   get:
 *     tags:
 *     - Cifras
 *     summary: Cifras de la plataforma
 *     description: Pública, para la portada. Son solo conteos, sin datos de nadie. Una plataforma
 *       sin datos responde todo en 0.
 *     responses:
 *       200:
 *         description: Cifras actuales
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/cifras_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 */
router.route('/').get(cifrasController.obtener).all(metodoNoPermitido);

export default router;
