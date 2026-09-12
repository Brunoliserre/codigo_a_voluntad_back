import { Router } from 'express';
import * as colaboradoraController from '../controllers/colaboradora.controller.js';

const router = Router();

router.get('/', colaboradoraController.listar);
router.get('/:id', colaboradoraController.obtener);
router.post('/', colaboradoraController.crear);

export default router;
