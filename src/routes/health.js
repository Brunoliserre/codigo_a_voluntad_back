import { Router } from "express";
 
const router = Router();
 
/**
 * @openapi
 * /healthcheck:
 *   get:
 *     tags: [Sistema]
 *     summary: Verifica que el servicio esté operativo
 *     responses:
 *       200:
 *         description: El servicio responde correctamente
 */
router.get("/healthcheck", (req, res) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});
 
export default router;