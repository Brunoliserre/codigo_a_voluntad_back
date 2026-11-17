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
 *     summary: Lista las colaboraciones públicas
 *     description: Devuelve las participaciones, es decir las colaboraciones ACEPTADAS (quienes
 *       participan) y FINALIZADAS (quienes participaron), igual que la página de cada proyecto. Las
 *       postulaciones pendientes, rechazadas o canceladas quedan entre la persona y el colectivo y
 *       no figuran. Las anónimas figuran con colaboradora null. No incluye motivoBaja ni bajaPor.
 *       Se pagina con pagina y limite (por defecto, la primera página de 10, de la más nueva a la
 *       más vieja; con orden=antiguos, al revés).
 *     parameters:
 *     - $ref: '#/components/parameters/pagina'
 *     - $ref: '#/components/parameters/limite'
 *     - $ref: '#/components/parameters/orden'
 *     responses:
 *       200:
 *         description: Listado de colaboraciones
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
 *                       $ref: '#/components/schemas/colaboraciones_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /colaboraciones/{id}:
 *   get:
 *     tags:
 *     - Colaboraciones
 *     summary: Obtiene una colaboración pública por id
 *     description: Solo participaciones (ACEPTADA o FINALIZADA). Una postulación pendiente,
 *       rechazada o cancelada responde 404, igual que una inexistente, para no revelar que existe.
 *       No incluye motivoBaja ni bajaPor.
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
