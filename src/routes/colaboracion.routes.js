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
 *   post:
 *     tags:
 *     - Colaboraciones
 *     summary: Anota una colaboradora a un perfil de un proyecto
 *     description: Con anonima en true la contribución figura en la plataforma sin indicar quién la
 *       hizo.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/colaboraciones_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 proyectoId: 6ac69263c572246614386fa9
 *                 perfilId: 6ac69263c572246614386fb1
 *                 colaboradoraId: 6ac69263c572246614386fc2
 *                 anonima: false
 *     responses:
 *       201:
 *         description: Colaboración establecida
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/colaboraciones_respuesta'
 *         headers:
 *           Location:
 *             $ref: '#/components/headers/Location'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       409:
 *         description: El proyecto está finalizado y ya no admite colaboradoras
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       422:
 *         description: Alguno de los ids del body no existe (proyecto, colaboradora o perfil dentro
 *           del proyecto), o la colaboradora no cuenta con ninguna de las habilidades requeridas por
 *           el perfil
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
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
  .post(colaboracionController.crear)
  .all(metodoNoPermitido);
router.route('/:id').get(colaboracionController.obtener).all(metodoNoPermitido);

export default router;
