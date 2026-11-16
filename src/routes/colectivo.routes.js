import { Router } from 'express';
import * as colectivoController from '../controllers/colectivo.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';
import { esElColectivo, requiereRol } from '../middlewares/autorizacion.js';
import { Rol } from '../domain/usuario/rol.js';

const router = Router();

/**
 * @openapi
 * /colectivos:
 *   get:
 *     tags:
 *     - Colectivos
 *     summary: Lista los colectivos, opcionalmente filtrados por texto en el nombre
 *     description: Devuelve los resultados paginados con pagina y limite (por defecto, la primera
 *       página de 10, de lo más nuevo a lo más viejo; con orden=antiguos, al revés), junto con el
 *       total de resultados y de páginas.
 *     parameters:
 *     - $ref: '#/components/parameters/q'
 *     - $ref: '#/components/parameters/pagina'
 *     - $ref: '#/components/parameters/limite'
 *     - $ref: '#/components/parameters/orden'
 *     responses:
 *       200:
 *         description: Listado de colectivos
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *               - $ref: '#/components/schemas/pagina_respuesta'
 *               - type: object
 *                 properties:
 *                   resultados:
 *                     type: array
 *                     items:
 *                       $ref: '#/components/schemas/colectivos_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   post:
 *     tags:
 *     - Colectivos
 *     summary: Inscribe un nuevo colectivo
 *     description: Requiere sesión con rol ADMIN. El alta normal es POST /auth/registro, que crea
 *       el perfil y la cuenta.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/colectivos_body'
 *           examples:
 *             ejemplo:
 *               summary: Colectivo con todos los datos
 *               value:
 *                 nombre: Comedor Alegre
 *                 descripcion: Comedor infantil ubicado en el barrio de Liniers
 *                 localidadId: '1401401002'
 *                 tipoColectivo: ASOCIACION_BARRIAL
 *             invalidoFaltanDatos:
 *               summary: Body incompleto (devuelve 400)
 *               value:
 *                 nombre: Comedor Alegre
 *                 descripcion: Comedor infantil ubicado en el barrio de Liniers
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       201:
 *         description: Colectivo creado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/colectivos_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /colectivos/{id}:
 *   get:
 *     tags:
 *     - Colectivos
 *     summary: Obtiene un colectivo por id
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Colectivo encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/colectivos_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   patch:
 *     tags:
 *     - Colectivos
 *     summary: Actualiza los datos del colectivo
 *     description: Requiere sesión del colectivo mismo. Solo se cambian los campos enviados. Con
 *       localidadId en null se borra la ubicación y el colectivo pasa a ser de alcance nacional; si
 *       la localidad no existe responde 400. La respuesta trae la ubicación con los nombres.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/colectivos_actualizar_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 descripcion: Comedor infantil y merendero del barrio de Liniers
 *                 localidadId: '1401401002'
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Colectivo actualizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/colectivos_respuesta'
 *       400:
 *         description: Body vacío, con campos desconocidos o tipos inválidos, o localidad inexistente
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /colectivos/{id}/proyectos:
 *   get:
 *     tags:
 *     - Colectivos
 *     - Proyectos
 *     summary: Lista los proyectos de un colectivo
 *     description: Pública, con los mismos filtros y paginación que GET /proyectos. Es la pantalla
 *       "mis proyectos" del colectivo logueado (su id sale de GET /auth/yo) y también la página
 *       pública de un colectivo. Si la pide el propio colectivo, cada proyecto trae además
 *       pendientes (las postulaciones que esperan su respuesta); para los demás ese campo no
 *       existe. Si el colectivo existe pero no tiene proyectos, la página viene
 *       vacía.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/q'
 *     - name: habilidades
 *       in: query
 *       description: Lista JSON de códigos de habilidad
 *       schema:
 *         type: string
 *       example: '["desarrollo_web_react"]'
 *     - name: estado
 *       in: query
 *       schema:
 *         type: string
 *         enum: [ACTIVO, PAUSADO, CANCELADO, FINALIZADO]
 *     - name: aceptaPostulaciones
 *       in: query
 *       description: true devuelve los activos con algún perfil con la búsqueda abierta y en fecha
 *         a hoy; false, el resto (finalizados, o sin ningún perfil buscando)
 *       schema:
 *         type: string
 *         enum: ['true', 'false']
 *     - $ref: '#/components/parameters/pagina'
 *     - $ref: '#/components/parameters/limite'
 *     - $ref: '#/components/parameters/ordenProyectos'
 *     responses:
 *       200:
 *         description: Proyectos del colectivo
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *               - $ref: '#/components/schemas/pagina_respuesta'
 *               - type: object
 *                 properties:
 *                   resultados:
 *                     type: array
 *                     items:
 *                       $ref: '#/components/schemas/proyectos_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 */
router
  .route('/')
  .get(colectivoController.listar)
  // Un colectivo nuevo se da de alta con POST /auth/registro, que crea el perfil y la cuenta
  // juntos. Esta ruta queda para la carga administrativa: sin cuenta, nadie podría editarlo
  .post(requiereRol(Rol.ADMIN), colectivoController.crear)
  .all(metodoNoPermitido);

router
  .route('/:id')
  .get(colectivoController.obtener)
  .patch(esElColectivo, colectivoController.actualizar)
  .all(metodoNoPermitido);
router.route('/:id/proyectos').get(colectivoController.listarProyectos).all(metodoNoPermitido);

export default router;
