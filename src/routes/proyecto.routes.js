import { Router } from 'express';
import * as proyectoController from '../controllers/proyecto.controller.js';

const router = Router();

/**
 * @openapi
 * /proyectos:
 *   get:
 *     tags: [Proyectos]
 *     summary: Lista todos los proyectos
 *     responses:
 *       200:
 *         description: Listado de proyectos
 *   post:
 *     tags: [Proyectos]
 *     summary: Crea un nuevo proyecto
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/proyectos_body'
 *     responses:
 *       201:
 *         description: Proyecto creado
 *       400:
 *         description: Faltan datos requeridos o son inválidos
 *
 * /proyectos/{id}:
 *   get:
 *     tags: [Proyectos]
 *     summary: Obtiene un proyecto por id
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Proyecto encontrado
 *       404:
 *         description: No existe el proyecto
 *
 * /proyectos/{id}/finalizar:
 *   patch:
 *     tags: [Proyectos]
 *     summary: Marca un proyecto como finalizado
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Proyecto finalizado con éxito
 *       400:
 *         description: El proyecto ya estaba finalizado o hubo un error de negocio
 *       404:
 *         description: No existe el proyecto
 */
router.get('/', proyectoController.listar);
router.get('/:id', proyectoController.obtener);
router.post('/', proyectoController.crear);
router.patch('/:id/finalizar', proyectoController.finalizar);

export default router;