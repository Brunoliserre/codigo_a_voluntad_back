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
 *   patch:
 *     tags: [Proyectos]
 *     summary: Actualiza parcialmente un proyecto
 *     description: Por ahora la única actualización admitida es finalizarlo. Una vez finalizado, no se pueden anotar nuevas personas colaboradoras.
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [estado]
 *             properties:
 *               estado:
 *                 type: string
 *                 enum: [FINALIZADO]
 *           example:
 *             estado: FINALIZADO
 *     responses:
 *       200:
 *         description: Proyecto finalizado
 *       400:
 *         description: El body es inválido
 *       404:
 *         description: No existe el proyecto
 *       409:
 *         description: El proyecto ya estaba finalizado
 */
router.get('/', proyectoController.listar);
router.get('/:id', proyectoController.obtener);
router.post('/', proyectoController.crear);
router.patch('/:id', proyectoController.actualizar);

// Rutas de perfiles
router.get('/:id/perfiles', proyectoController.listarPerfiles);
router.get('/:id/perfiles/:perfilId', proyectoController.obtenerPerfil);
router.post('/:id/perfiles', proyectoController.agregarPerfil);
router.delete('/:id/perfiles/:perfilId', proyectoController.eliminarPerfil);

// Rutas de logros
router.get('/:id/logros', proyectoController.listarLogros);
router.post('/:id/logros', proyectoController.agregarLogro);
router.delete('/:id/logros/:logroId', proyectoController.eliminarLogro);


export default router;
