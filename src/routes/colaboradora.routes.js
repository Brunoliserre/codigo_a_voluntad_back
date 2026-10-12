import { Router } from 'express';
import * as colaboradoraController from '../controllers/colaboradora.controller.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';

const router = Router();

/**
 * @openapi
 * /colaboradoras:
 *   get:
 *     tags:
 *     - Colaboradoras
 *     summary: Lista las colaboradoras, o busca las candidatas para un perfil
 *     description: Sin filtros devuelve todas las colaboradoras, sin paginación (mejora pendiente).
 *       Con potencialesParaProyectoId y potencialesParaPerfilId (siempre juntos) devuelve las candidatas
 *       que cubren el perfil. Es una búsqueda de candidatas, no las colaboradoras del proyecto.
 *     parameters:
 *     - name: potencialesParaProyectoId
 *       in: query
 *       description: Proyecto que contiene el perfil. Se envía junto con potencialesParaPerfilId
 *       schema:
 *         $ref: '#/components/schemas/object_id'
 *     - name: potencialesParaPerfilId
 *       in: query
 *       description: Perfil para el que se buscan candidatas. Se envía junto con potencialesParaProyectoId
 *       schema:
 *         $ref: '#/components/schemas/object_id'
 *     responses:
 *       200:
 *         description: Listado de colaboradoras
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/colaboradoras_respuesta'
 *       400:
 *         description: Ids mal formados, o se envió uno solo de los dos parámetros de búsqueda
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       404:
 *         description: No existe el proyecto indicado en el filtro, o el perfil dentro del proyecto
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   post:
 *     tags:
 *     - Colaboradoras
 *     summary: Registra una nueva colaboradora
 *     description: Los habilidadIds que no corresponden a ninguna habilidad se ignoran.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/colaboradoras_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 nickname: superDev123
 *                 presentacion: Desarrollo backend con Node
 *                 mediosDeContacto:
 *                 - tipo: EMAIL
 *                   valor: superdev@mail.com
 *                 aceptaMensajesInternos: true
 *                 aceptaNotificacionesExternas: true
 *                 medioPreferido: EMAIL
 *                 pronombres:
 *                 - pronombre: ELLA
 *                 habilidadIds:
 *                 - 6ac69263c572246614386fd3
 *     responses:
 *       201:
 *         description: Colaboradora registrada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/colaboradoras_respuesta'
 *         headers:
 *           Location:
 *             $ref: '#/components/headers/Location'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /colaboradoras/{id}:
 *   get:
 *     tags:
 *     - Colaboradoras
 *     summary: Obtiene una colaboradora por id
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     responses:
 *       200:
 *         description: Colaboradora encontrada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/colaboradoras_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 *   patch:
 *     tags:
 *     - Colaboradoras
 *     summary: Actualiza los consentimientos de contacto y el medio preferido
 *     description: Solo se cambian los campos enviados. Aceptar notificaciones externas exige aceptar
 *       mensajes internos y tener al menos un medio de contacto registrado. El medio preferido tiene
 *       que ser de un tipo registrado; con null se borra.
 *     parameters:
 *     - $ref: '#/components/parameters/id'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/colaboradoras_preferencias_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 aceptaNotificacionesExternas: true
 *                 medioPreferido: WHATSAPP
 *     responses:
 *       200:
 *         description: Colaboradora actualizada
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/colaboradoras_respuesta'
 *       400:
 *         description: Body vacío, con campos desconocidos o con tipos inválidos, o id mal formado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       404:
 *         $ref: '#/components/responses/NoEncontrado'
 *       422:
 *         description: El estado resultante es inconsistente (notificaciones externas sin mensajes internos,
 *           sin medios de contacto, o medio preferido de un tipo no registrado)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 */
router
  .route('/')
  .get(colaboradoraController.listar)
  .post(colaboradoraController.crear)
  .all(metodoNoPermitido);
router
  .route('/:id')
  .get(colaboradoraController.obtener)
  .patch(colaboradoraController.actualizar)
  .all(metodoNoPermitido);

export default router;
