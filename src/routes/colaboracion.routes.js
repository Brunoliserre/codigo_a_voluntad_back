import { Router } from 'express';
import * as colaboracionController from '../controllers/colaboracion.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';

const router = Router();

/**
 * @openapi
 * /colaboraciones:
 *   get:
 *     tags:
 *     - Colaboraciones
 *     summary: Lista todas las colaboraciones
 *     description: 'Devuelve la colección completa: todavía no hay paginación (mejora pendiente).'
 *     responses:
 *       200:
 *         description: Listado de colaboraciones
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/colaboraciones_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /colaboraciones/{id}:
 *   get:
 *     tags:
 *     - Colaboraciones
 *     summary: Obtiene una colaboración por id
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Colaboración encontrada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/colaboraciones_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 */
router
  .route('/')
  .get(colaboracionController.listar)
  // Ya no hay alta directa: una colaboración nace como postulación (POST /proyectos/:id/postulaciones)
  // y solo el colectivo la acepta. Un POST acá responde 405
  .all(metodoNoPermitido);
router.route('/:id').get(colaboracionController.obtener).all(metodoNoPermitido);

export default router;
