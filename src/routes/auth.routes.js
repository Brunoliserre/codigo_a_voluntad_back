import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { requiereSesion } from '../middlewares/autorizacion.js';
import { metodoNoPermitido } from '../middlewares/metodo-no-permitido.js';

const router = Router();

/**
 * @openapi
 * /auth/registro:
 *   post:
 *     tags:
 *     - Auth
 *     summary: Crea una cuenta junto con su perfil (colaboradora o colectivo) y la deja logueada
 *     description: 'Según el tipo, el body trae el perfil de la colaboradora o del colectivo, con los
 *       mismos campos que POST /colaboradoras y POST /colectivos. Responde con el JWT en la cookie
 *       httpOnly "token", igual que el login. No se pueden registrar administradores.'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/auth_registro_body'
 *           examples:
 *             colaboradora:
 *               summary: Colaboradora anónima (solo nickname)
 *               value:
 *                 tipo: COLABORADORA
 *                 email: ana@mail.com
 *                 password: unaClaveSegura
 *                 colaboradora:
 *                   nickname: anadev
 *                   aceptaMensajesInternos: true
 *             colectivo:
 *               summary: Colectivo
 *               value:
 *                 tipo: COLECTIVO
 *                 email: contacto@comedoralegre.org
 *                 password: unaClaveSegura
 *                 colectivo:
 *                   nombre: Comedor Alegre
 *                   descripcion: Comedor infantil ubicado en el barrio de Liniers
 *                   tipoColectivo: ASOCIACION_BARRIAL
 *             invalidoPasswordCorta:
 *               summary: Contraseña de menos de 8 caracteres (devuelve 400)
 *               value:
 *                 tipo: COLABORADORA
 *                 email: ana@mail.com
 *                 password: corta
 *                 colaboradora:
 *                   nickname: anadev
 *     responses:
 *       201:
 *         description: Cuenta creada y logueada
 *         headers:
 *           Set-Cookie:
 *             $ref: '#/components/headers/CookieConToken'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/usuarios_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       409:
 *         description: Ya existe una cuenta con ese email
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       422:
 *         description: El perfil referencia algo que no existe (ej. una habilidad o una localidad)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /auth/email-disponible:
 *   get:
 *     tags:
 *     - Auth
 *     summary: Indica si un email todavía no tiene cuenta
 *     description: 'Lo usa el registro al terminar el paso «Tu cuenta», para avisar que el email ya
 *       está registrado antes de pedir el perfil. El email se normaliza como en el registro (sin
 *       espacios y en minúsculas). Responde 200 en los dos casos. No reemplaza al 409 de
 *       POST /auth/registro: entre esta consulta y el alta otra persona puede registrar el mismo email.'
 *     parameters:
 *     - in: query
 *       name: email
 *       required: true
 *       schema:
 *         type: string
 *         format: email
 *       example: ana@mail.com
 *     responses:
 *       200:
 *         description: Si el email está libre (disponible true) o ya tiene una cuenta (false)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               required: [email, disponible]
 *               properties:
 *                 email:
 *                   type: string
 *                   description: El email normalizado
 *                   example: ana@mail.com
 *                 disponible:
 *                   type: boolean
 *                   example: false
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /auth/login:
 *   post:
 *     tags:
 *     - Auth
 *     summary: Inicia sesión con email y contraseña
 *     description: 'Valida la contraseña contra su hash y firma un JWT (id, rol y perfil que representa),
 *       que se devuelve en la cookie httpOnly "token".'
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/auth_login_body'
 *           examples:
 *             ejemplo:
 *               summary: Ejemplo válido
 *               value:
 *                 email: ana@mail.com
 *                 password: unaClaveSegura
 *     responses:
 *       200:
 *         description: Logueado
 *         headers:
 *           Set-Cookie:
 *             $ref: '#/components/headers/CookieConToken'
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/usuarios_respuesta'
 *       400:
 *         $ref: '#/components/responses/ErrorValidacion'
 *       401:
 *         description: Email o contraseña incorrectos (mismo mensaje en los dos casos)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/error_respuesta'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /auth/yo:
 *   get:
 *     tags:
 *     - Auth
 *     summary: Devuelve el usuario logueado
 *     description: 'Como el front no puede leer la cookie (es httpOnly), la llama al cargar para saber
 *       quién está logueado y con qué rol. 401 si no hay token o si es inválido o venció.'
 *     security:
 *     - cookieSesion: []
 *     responses:
 *       200:
 *         description: Usuario logueado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/usuarios_respuesta'
 *       401:
 *         $ref: '#/components/responses/NoAutenticado'
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 * /auth/logout:
 *   post:
 *     tags:
 *     - Auth
 *     summary: Cierra la sesión
 *     description: 'Borra la cookie "token". El servidor no guarda nada (stateless), así que no hay nada
 *       más que invalidar: un token copiado antes del logout sirve hasta que vence (exp). Sin cookie también
 *       responde 204.'
 *     responses:
 *       204:
 *         description: Sesión cerrada
 *       405:
 *         $ref: '#/components/responses/MetodoNoPermitido'
 */
router.route('/registro').post(authController.registro).all(metodoNoPermitido);
router.route('/email-disponible').get(authController.emailDisponible).all(metodoNoPermitido);
router.route('/login').post(authController.login).all(metodoNoPermitido);
router.route('/yo').get(requiereSesion, authController.yo).all(metodoNoPermitido);
router.route('/logout').post(authController.logout).all(metodoNoPermitido);

export default router;
