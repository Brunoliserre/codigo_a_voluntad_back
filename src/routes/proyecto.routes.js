import { Router } from 'express';
import * as proyectoController from '../controllers/proyecto.controller.js';

const router = Router();

router.get('/', proyectoController.listar);
router.get('/:id', proyectoController.obtener);
router.post('/', proyectoController.crear);
router.patch('/:id/finalizar', proyectoController.finalizar);

export default router;
