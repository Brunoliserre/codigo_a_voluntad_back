import { Router } from 'express';
import * as colaboradoraController from '../controllers/colaboradora.controller.js';

const router = Router();

/**
 * @openapi
 * /colaboradoras:
 *   get:
 *     tags: [Colaboradoras]
 *     summary: Lista todas las colaboradoras
 *     responses:
 *       200:
 *         description: Listado de colaboradoras
 *   post:
 *     tags: [Colaboradoras]
 *     summary: Registra una nueva colaboradora
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/colaboradoras_body'
 *     responses:
 *       201:
 *         description: Colaboradora creada
 *       400:
 *         description: Faltan datos requeridos
 *
 * /colaboradoras/{id}:
 *   get:
 *     tags: [Colaboradoras]
 *     summary: Obtiene una colaboradora por id
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: integer
 *         example: 1
 *     responses:
 *       200:
 *         description: Colaboradora encontrada
 *       404:
 *         description: No existe la colaboradora
 */
router.get('/', colaboradoraController.listar);
router.get('/:id', colaboradoraController.obtener);
router.post('/', colaboradoraController.crear);

export default router;
