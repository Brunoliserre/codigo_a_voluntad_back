import { Router } from 'express';
import * as colectivoController from '../controllers/colectivo.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';

const router = Router();

/**
 * @openapi
 * /colectivos:
 *   get:
 *     tags: [Colectivos]
 *     summary: Lista todos los colectivos
 *     responses:
 *       200:
 *         description: Listado de colectivos
 *   post:
 *     tags: [Colectivos]
 *     summary: Inscribe un nuevo colectivo
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/colectivos_body'
 *           examples:
 *             completo:
 *               summary: Colectivo con todos los datos
 *               value:
 *                 nombre: Comedor Alegre
 *                 descripcion: Comedor infantil ubicado en el barrio de Liniers
 *                 ubicacion: CABA
 *                 tipoColectivo: ASOCIACION_BARRIAL
 *             faltanDatos:
 *               summary: Body incompleto (devuelve 400)
 *               value:
 *                 nombre: Comedor Alegre
 *                 descripcion: Comedor infantil ubicado en el barrio de Liniers
 *     responses:
 *       201:
 *         description: Colectivo creado
 *       400:
 *         description: Faltan datos requeridos
 */
router
  .route('/')
  .get(colectivoController.listar)
  .post(colectivoController.crear)
  .all(metodoNoPermitido);

/**
 * @openapi
 * /colectivos/{id}:
 *   get:
 *     tags: [Colectivos]
 *     summary: Obtiene un colectivo por id
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Colectivo encontrado
 *       404:
 *         description: No existe el colectivo
 */
router.route('/:id').get(colectivoController.obtener).all(metodoNoPermitido);

export default router;
