import { Router } from 'express';
import * as colaboracionController from '../controllers/colaboracion.controller.js';

const router = Router();

router.get('/', colaboracionController.listar);
router.get('/:id', colaboracionController.obtener);
router.post('/', colaboracionController.crear);

export default router;
