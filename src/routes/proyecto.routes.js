import { Router } from 'express';
import * as proyectoController from '../controllers/proyecto.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';

const router = Router();

/**
 * @openapi
 * /proyectos:
 *   get:
 *     tags:
 *     - Proyectos
 *     summary: Lista los proyectos, o busca los potenciales para una colaboradora
 *     description: Sin filtros devuelve todos los proyectos, sin paginación (mejora pendiente). Con
 *       potencialesParaColaboradoraId devuelve los proyectos activos con algún perfil que la colaboradora
 *       puede cubrir. Es una búsqueda de candidatos, no los proyectos de la colaboradora.
 *     parameters:
 *     - name: potencialesParaColaboradoraId
 *       in: query
 *       schema:
 *         $ref: '#/components/schemas/object_id'
 *     responses:
 *       200:
 *         description: Listado de proyectos
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/proyectos_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         description: No existe la colaboradora indicada en el filtro
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   post:
 *     tags:
 *     - Proyectos
 *     summary: Crea un nuevo proyecto con al menos un perfil
 *     description: Los ids de habilidades de los perfiles que no corresponden a ninguna habilidad se
 *       ignoran.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/proyectos_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 titulo: Sitio web institucional
 *                 descripcion: Necesitamos una web para difundir la causa
 *                 perfiles:
 *                 - descripcion: Tester
 *                   compromiso:
 *                     unidad: HORAS_MENSUALES
 *                     cantidad: 5
 *                   modalidades:
 *                   - GRATUITA
 *                   habilidadesRequeridasIds:
 *                   - 6ac69263c572246614386fd3
 *                   habilidadesOpcionalesIds: []
 *                 enlaceSistema: https://sitio.example.org
 *                 enlaceCodigoFuente: https://github.com/colectivo/sitio
 *                 colectivoId: 6ac69263c572246614386fa8
 *     responses:
 *       201:
 *         description: Proyecto creado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/proyectos_respuesta'
 *         headers:
 *           Location:
 *             $ref: '#/components/headers/Location'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       422:
 *         $ref: '#/components/responses/ReferenciaInexistente'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /proyectos/{id}:
 *   get:
 *     tags:
 *     - Proyectos
 *     summary: Obtiene un proyecto por id
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Proyecto encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/proyectos_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   patch:
 *     tags:
 *     - Proyectos
 *     summary: Finaliza un proyecto
 *     description: Es la única actualización admitida. Una vez finalizado, no se pueden anotar nuevas
 *       personas colaboradoras.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/proyectos_estado_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 estado: FINALIZADO
 *     responses:
 *       200:
 *         description: Proyecto finalizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/proyectos_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       409:
 *         description: El proyecto ya estaba finalizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /proyectos/{id}/perfiles:
 *   get:
 *     tags:
 *     - Perfiles
 *     summary: Lista los perfiles de un proyecto
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Perfiles del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/perfiles_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   post:
 *     tags:
 *     - Perfiles
 *     summary: Agrega un perfil a un proyecto
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/perfiles_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 descripcion: Tester
 *                 compromiso:
 *                   unidad: HORAS_MENSUALES
 *                   cantidad: 5
 *                 modalidades:
 *                 - GRATUITA
 *                 habilidadesRequeridasIds:
 *                 - 6ac69263c572246614386fd3
 *                 habilidadesOpcionalesIds: []
 *     responses:
 *       201:
 *         description: Perfil agregado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/perfiles_respuesta'
 *         headers:
 *           Location:
 *             $ref: '#/components/headers/Location'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       409:
 *         description: El proyecto está finalizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /proyectos/{id}/perfiles/{perfilId}:
 *   get:
 *     tags:
 *     - Perfiles
 *     summary: Obtiene un perfil de un proyecto
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/perfilId'
 *     responses:
 *       200:
 *         description: Perfil encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/perfiles_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         description: No existe el proyecto, o el perfil dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   delete:
 *     tags:
 *     - Perfiles
 *     summary: Quita un perfil de un proyecto
 *     description: No valida que quede al menos un perfil ni que el perfil no tenga colaboraciones.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/perfilId'
 *     responses:
 *       204:
 *         description: Perfil quitado
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         description: No existe el proyecto, o el perfil dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /proyectos/{id}/logros:
 *   get:
 *     tags:
 *     - Logros
 *     summary: Lista los logros de un proyecto
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Logros del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/logros_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   post:
 *     tags:
 *     - Logros
 *     summary: Carga un logro en un proyecto
 *     description: No informa Location porque un logro no tiene GET propio. No valida que el proyecto
 *       esté activo.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/logros_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 descripcion: Primer prototipo funcionando
 *                 porcentajeConcrecion: 30
 *     responses:
 *       201:
 *         description: Logro cargado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/logros_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /proyectos/{id}/logros/{logroId}:
 *   delete:
 *     tags:
 *     - Logros
 *     summary: Quita un logro de un proyecto
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/logroId'
 *     responses:
 *       204:
 *         description: Logro quitado
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         description: No existe el proyecto, o el logro dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 */
router
  .route('/')
  .get(proyectoController.listar)
  .post(proyectoController.crear)
  .all(metodoNoPermitido);
router
  .route('/:id')
  .get(proyectoController.obtener)
  .patch(proyectoController.actualizar)
  .all(metodoNoPermitido);

// Rutas de perfiles
router
  .route('/:id/perfiles')
  .get(proyectoController.listarPerfiles)
  .post(proyectoController.agregarPerfil)
  .all(metodoNoPermitido);
router
  .route('/:id/perfiles/:perfilId')
  .get(proyectoController.obtenerPerfil)
  .delete(proyectoController.eliminarPerfil)
  .all(metodoNoPermitido);

// Rutas de logros
router
  .route('/:id/logros')
  .get(proyectoController.listarLogros)
  .post(proyectoController.agregarLogro)
  .all(metodoNoPermitido);
router
  .route('/:id/logros/:logroId')
  .delete(proyectoController.eliminarLogro)
  .all(metodoNoPermitido);


export default router;
