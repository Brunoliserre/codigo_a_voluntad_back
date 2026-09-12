import { Router } from 'express';
import * as colectivoController from '../controllers/colectivo.controller.js';

const router = Router();

router.get('/', colectivoController.listar);
router.get('/:id', colectivoController.obtener);
router.post('/', colectivoController.crear);

export default router;
