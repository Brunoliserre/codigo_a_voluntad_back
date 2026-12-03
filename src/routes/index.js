import { Router } from 'express';
import healthRoutes from './health.js';
import colectivoRoutes from './colectivo.routes.js';
import colaboradoraRoutes from './colaboradora.routes.js';
import habilidadRoutes from './habilidad.routes.js';
import proyectoRoutes from './proyecto.routes.js';
import colaboracionRoutes from './colaboracion.routes.js';
import mensajeInternoRoutes from './mensaje-interno.routes.js';
import authRoutes from './auth.routes.js';
import provinciaRoutes from './provincia.routes.js';
import cifrasRoutes from './cifras.routes.js';

const router = Router();

router.use(healthRoutes);
router.use('/auth', authRoutes);
router.use('/colectivos', colectivoRoutes);
router.use('/colaboradoras/:id/mensajes', mensajeInternoRoutes);
router.use('/colaboradoras', colaboradoraRoutes);
router.use('/habilidades', habilidadRoutes);
router.use('/proyectos', proyectoRoutes);
router.use('/colaboraciones', colaboracionRoutes);
router.use('/provincias', provinciaRoutes);
router.use('/cifras', cifrasRoutes);

export default router;
