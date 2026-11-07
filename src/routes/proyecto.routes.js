import { Router } from 'express';
import * as proyectoController from '../controllers/proyecto.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';
import { esDuenoDelProyecto, requiereRol } from '../middlewares/autorizacion.js';
import { Rol } from '../domain/usuario/rol.js';

const router = Router();

/**
 * @openapi
 * /proyectos:
 *   get:
 *     tags:
 *     - Proyectos
 *     summary: Lista los proyectos, opcionalmente filtrados por habilidades y estado
 *     description: Devuelve los resultados paginados con pagina y limite (por defecto, la primera
 *       página de 10, ordenada por id), junto con el total de resultados y de páginas. Para buscar proyectos para una colaboradora se envían los códigos de sus habilidades, y se
 *       devuelven los que requieren al menos una en algún perfil. Un código inexistente no es error,
 *       no coincide con nada.
 *     parameters:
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
 *     - $ref: '#/components/parameters/pagina'
 *     - $ref: '#/components/parameters/limite'
 *     responses:
 *       200:
 *         description: Listado de proyectos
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
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   post:
 *     tags:
 *     - Proyectos
 *     summary: Crea un nuevo proyecto con al menos un perfil
 *     description: Requiere sesión con rol COLECTIVO. El proyecto queda a nombre del colectivo
 *       logueado. Los ids de habilidades de los perfiles que no corresponden a ninguna habilidad se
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
 *                   - 6ac69263-c572-4246-a614-386fd3000000
 *                   habilidadesOpcionalesIds: []
 *                   cupo: 2
 *                 enlaceSistema: https://sitio.example.org
 *                 enlaceCodigoFuente: https://github.com/colectivo/sitio
 *                 busquedaAbierta: true
 *                 busquedaHasta: "2026-12-31T23:59:59Z"
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       201:
 *         description: Proyecto creado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/proyectos_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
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
 *     description: Requiere sesión del colectivo dueño del proyecto. Es la única actualización
 *       admitida. Una vez finalizado, no se pueden anotar nuevas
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
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Proyecto finalizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/proyectos_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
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
 *     description: Requiere sesión del colectivo dueño del proyecto.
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
 *                 - 6ac69263-c572-4246-a614-386fd3000000
 *                 habilidadesOpcionalesIds: []
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       201:
 *         description: Perfil agregado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/perfiles_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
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
 *   patch:
 *     tags:
 *     - Perfiles
 *     summary: Actualiza un perfil de un proyecto
 *     description: Requiere sesión del colectivo dueño del proyecto. Solo se cambian los campos
 *       enviados, con las mismas reglas que al crear el perfil.
 *       El compromiso, las modalidades y las listas de habilidades se reemplazan enteros. No se puede
 *       editar un perfil de un proyecto finalizado.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/perfilId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/perfiles_cambios_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 descripcion: Tester E2E
 *                 compromiso:
 *                   unidad: HORAS_SEMANALES
 *                   cantidad: 4
 *             invalidoVacio:
 *               summary: Body sin campos (400)
 *               value: {}
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Perfil actualizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/perfiles_respuesta'
 *       400:
 *         description: Body vacío, con campos desconocidos o con valores inválidos, alguna habilidad
 *           inexistente, o id mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         description: No existe el proyecto, o el perfil dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       409:
 *         description: El proyecto está finalizado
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
 *     description: Requiere sesión del colectivo dueño del proyecto. No se puede quitar un perfil
 *       que tenga colaboraciones. No valida que quede al menos
 *       un perfil.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/perfilId'
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       204:
 *         description: Perfil quitado
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         description: No existe el proyecto, o el perfil dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       409:
 *         description: El perfil tiene colaboraciones registradas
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
 *     description: Requiere sesión del colectivo dueño del proyecto. No valida que el proyecto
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
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       201:
 *         description: Logro cargado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/logros_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /proyectos/{id}/logros/{logroId}:
 *   get:
 *     tags:
 *     - Logros
 *     summary: Obtiene un logro de un proyecto
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/logroId'
 *     responses:
 *       200:
 *         description: Logro encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/logros_respuesta'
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
 *   patch:
 *     tags:
 *     - Logros
 *     summary: Actualiza un logro de un proyecto
 *     description: Requiere sesión del colectivo dueño del proyecto. Solo se cambian los campos
 *       enviados, con las mismas reglas que al cargar el logro.
 *       Igual que la carga, no valida que el proyecto esté activo.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/logroId'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/logros_cambios_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 porcentajeConcrecion: 45
 *             invalidoPorcentaje:
 *               summary: Porcentaje mayor a 100 (400)
 *               value:
 *                 porcentajeConcrecion: 120
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Logro actualizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/logros_respuesta'
 *       400:
 *         description: Body vacío, con campos desconocidos o con valores inválidos, o id mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
 *       404:
 *         description: No existe el proyecto, o el logro dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   delete:
 *     tags:
 *     - Logros
 *     summary: Quita un logro de un proyecto
 *     description: Requiere sesión del colectivo dueño del proyecto.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     - $ref: '#/components/parameters/logroId'
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       204:
 *         description: Logro quitado
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       403:
 *         $ref: '#/components/responses/SinPermiso'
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
  .post(requiereRol(Rol.COLECTIVO), proyectoController.crear)
  .all(metodoNoPermitido);
router
  .route('/:id')
  .get(proyectoController.obtener)
  .patch(esDuenoDelProyecto, proyectoController.actualizar)
  .all(metodoNoPermitido);

// Rutas de perfiles
router
  .route('/:id/perfiles')
  .get(proyectoController.listarPerfiles)
  .post(esDuenoDelProyecto, proyectoController.agregarPerfil)
  .all(metodoNoPermitido);
router
  .route('/:id/perfiles/:perfilId')
  .get(proyectoController.obtenerPerfil)
  .patch(esDuenoDelProyecto, proyectoController.actualizarPerfil)
  .delete(esDuenoDelProyecto, proyectoController.eliminarPerfil)
  .all(metodoNoPermitido);

// Rutas de logros
router
  .route('/:id/logros')
  .get(proyectoController.listarLogros)
  .post(esDuenoDelProyecto, proyectoController.agregarLogro)
  .all(metodoNoPermitido);
router
  .route('/:id/logros/:logroId')
  .get(proyectoController.obtenerLogro)
  .patch(esDuenoDelProyecto, proyectoController.actualizarLogro)
  .delete(esDuenoDelProyecto, proyectoController.eliminarLogro)
  .all(metodoNoPermitido);

export default router;
