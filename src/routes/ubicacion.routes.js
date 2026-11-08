import { Router } from 'express';
import * as ubicacionController from '../controllers/ubicacion.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';

const router = Router();

/**
 * @openapi
 * /ubicaciones/provincias:
 *   get:
 *     tags:
 *     - Ubicaciones
 *     summary: Lista las provincias
 *     description: Salen del snapshot de Geo que la API tiene en memoria, ordenadas por nombre. Es
 *       pública porque el formulario de registro la necesita antes de que haya sesión.
 *     responses:
 *       200:
 *         description: Listado de provincias
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/provincias_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *       503:
 *         $ref: '#/components/responses/ServicioNoDisponible'
 * /ubicaciones/provincias/{provinciaId}/localidades:
 *   get:
 *     tags:
 *     - Ubicaciones
 *     summary: Lista las localidades de una provincia
 *     description: Ordenadas por nombre. El id de cada localidad es el localidadId que se manda al
 *       registrar un colectivo.
 *     parameters:
 *     - name: provinciaId
 *       in: path
 *       required: true
 *       description: Código de provincia de 2 dígitos del INDEC
 *       schema:
 *         type: string
 *         pattern: '^\d{2}$'
 *         example: '14'
 *     responses:
 *       200:
 *         description: Localidades de la provincia
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/localidades_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *       503:
 *         $ref: '#/components/responses/ServicioNoDisponible'
 */
// Públicas: el formulario de registro las necesita antes de que haya sesión
router.route('/provincias').get(ubicacionController.listarProvincias).all(metodoNoPermitido);
router
  .route('/provincias/:provinciaId/localidades')
  .get(ubicacionController.listarLocalidades)
  .all(metodoNoPermitido);

export default router;
