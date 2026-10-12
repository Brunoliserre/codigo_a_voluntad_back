import { Router } from 'express';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';

const router = Router();

/**
 * @openapi
 * /healthcheck:
 *   get:
 *     tags:
 *     - Sistema
 *     summary: Verifica que el servicio esté operativo
 *     responses:
 *       200:
 *         description: El servicio responde correctamente
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 */
router
  .route('/healthcheck')
  .get((req, res) => {
    res.status(200).json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  })
  .all(metodoNoPermitido);

export default router;
