import { Router } from 'express';
import * as habilidadController from '../controllers/habilidad.controller.js';

const router = Router();

router.get('/', habilidadController.listar);
router.get('/:id', habilidadController.obtener);
router.post('/', habilidadController.crear);

export default router;
