import { Router } from 'express';
import * as habilidadController from '../controllers/habilidad.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';
import { requiereRol } from '../middlewares/autorizacion.js';
import { Rol } from '../domain/usuario/rol.js';

const router = Router();

/**
 * @openapi
 * /habilidades:
 *   get:
 *     tags:
 *     - Habilidades
 *     summary: Lista todas las habilidades
 *     description: 'Devuelve la colección completa: todavía no hay paginación (mejora pendiente).'
 *     responses:
 *       200:
 *         description: Listado de habilidades
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/habilidades_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   post:
 *     tags:
 *     - Habilidades
 *     summary: Crea una nueva habilidad
 *     description: Requiere sesión con rol ADMIN. El código se genera a partir del título
 *       normalizado en snake case.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/habilidades_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 titulo: Testing E2E con Cypress
 *                 descripcion: Pruebas end to end automatizadas
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       201:
 *         description: Habilidad creada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/habilidades_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       409:
 *         description: Ya existe una habilidad con ese código o ese título (normalizado)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /habilidades/{id}:
 *   get:
 *     tags:
 *     - Habilidades
 *     summary: Obtiene una habilidad por id
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Habilidad encontrada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/habilidades_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   patch:
 *     tags:
 *     - Habilidades
 *     summary: Cambia el título de una habilidad
 *     description: Requiere sesión con rol ADMIN. El código no cambia, porque el front lo usa en
 *       las URLs y en los filtros (?habilidades=).
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             additionalProperties: false
 *             required: [titulo]
 *             properties:
 *               titulo:
 *                 type: string
 *                 minLength: 1
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 titulo: Desarrollo web con React
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Habilidad actualizada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/habilidades_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *       409:
 *         description: Otra habilidad ya tiene ese código o ese título (normalizado)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 */
router
  .route('/')
  .get(habilidadController.listar)
  .post(requiereRol(Rol.ADMIN), habilidadController.crear)
  .all(metodoNoPermitido);
router
  .route('/:id')
  .get(habilidadController.obtener)
  .patch(requiereRol(Rol.ADMIN), habilidadController.actualizar)
  .all(metodoNoPermitido);

export default router;
