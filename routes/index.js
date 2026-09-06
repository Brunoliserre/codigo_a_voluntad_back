import { Router } from "express";
import healthRoutes from "./health.js";

const router = Router();

router.use(healthRoutes);
// router.use("/colectivos", colectivoRoutes);

export default router;