# Código a Voluntad — Backend

Trabajo Práctico Integrador — Desarrollo de Software — UTN FRBA — 2C 2026
**Grupo 7**

Plataforma que vincula colectivos que necesitan desarrollar software con
personas colaboradoras del ámbito del desarrollo.

**En producción** (DigitalOcean, ver [Despliegue](#despliegue)):

| Qué               | Dirección                                       |
| ----------------- | ----------------------------------------------- |
| Front             | https://134-122-10-215.sslip.io/                |
| API (healthcheck) | https://134-122-10-215.sslip.io/api/healthcheck |
| Documentación     | https://134-122-10-215.sslip.io/api/docs        |

## Integrantes

- Tomás Masia
- Nicolás Delorte
- Bruno Liserre

## Stack

- Node.js 22 + Express 5
- MongoDB 7 con Mongoose para la persistencia
- Zod para la validación de la entrada
- Jest para testing (los tests de integración usan MongoDB en memoria con `mongodb-memory-server`)
- Swagger (OpenAPI 3.0) con `swagger-jsdoc` para documentación
- Docker y Docker Compose

## Cómo levantarlo

### Con Docker (recomendado)

```bash
cp .env.example .env        # completar JWT_SECRET (ver abajo): sin él, el compose no arranca
docker compose up --build
```

Levanta la API en `http://localhost:3000/api` y MongoDB. Los datos persisten en el volumen
`mongo-data`.

### Local

Hace falta una instancia de MongoDB. La más simple es la del compose, que la expone en el
puerto 27018:

```bash
docker compose up -d mongo
cp .env.example .env        # PORT, MONGO_URI, GEO_API_URL, NOTIFICADOR_FALLAN, CORS_ORIGIN, JWT_SECRET
npm install
npm run dev
```

`JWT_SECRET` viene vacío en `.env.example` y hay que completarlo: firma los tokens de sesión y sin él
el login falla. Para generar uno:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

La API queda en `http://localhost:3000/api`. El endpoint `/api/healthcheck` verifica que el servicio
esté operativo.

### Front servido por el backend

En producción el mismo servidor expone la API y el front compilado, así que comparten origen:

- Todo lo que empieza con `/api` es la API. Una ruta de API inexistente responde `404` en JSON.
- Si existe la carpeta `FRONT_DIST` (por defecto `public/`) con un `index.html`, se sirven sus
  archivos, y cualquier otro `GET` devuelve el `index.html` para que React Router resuelva la
  página. Sin esa carpeta el backend funciona solo como API.
- CORS se activa únicamente si se define `CORS_ORIGIN`. Hace falta en desarrollo cuando el front
  (Vite, `localhost:5173`) llama directo a este puerto; en producción no se define.

### Autenticación

- `POST /api/auth/registro` crea la cuenta junto con su perfil (colectivo o colaboradora).
- `POST /api/auth/login` deja la sesión en una cookie httpOnly (`token`, un JWT); `GET /api/auth/yo`
  devuelve el usuario logueado y `POST /api/auth/logout` la borra.
- Las lecturas son públicas. Modificar datos pide sesión (`401` si no hay) y permiso: el colectivo
  dueño del proyecto, la colaboradora misma o el rol ADMIN (`403` si no corresponde).

### Datos de prueba (seed)

La seed **no corre al arrancar**: se carga a mano.

```bash
npm run seed                                    # agrega los datos iniciales
npm run seed:reset                              # borra todo y vuelve a cargar
docker compose exec app npm run seed:reset      # con Docker
```

Los colectivos usan la API de Geo Information, alojada en el plan gratuito de Render: si estuvo
inactiva, la primera llamada tarda hasta un minuto y la seed puede fallar con `502`. Conviene
despertarla antes (abrir `GEO_API_URL` en el navegador) y reintentar.

La seed crea una cuenta por cada perfil, todas con la contraseña `demo1234`:

| Rol          | Email                         | Perfil                                       |
| ------------ | ----------------------------- | -------------------------------------------- |
| ADMIN        | `admin@codigoavoluntad.org`   | Carga habilidades y perfiles a mano          |
| COLECTIVO    | `laura@comedoralegre.org`     | Comedor Alegre (dueño de 2 proyectos)        |
| COLECTIVO    | `marcos@comedoralegre.org`    | Comedor Alegre (segunda cuenta)              |
| COLECTIVO    | `equipo@almascaritativas.org` | Almas Caritativas (dueño de 1 proyecto)      |
| COLABORADORA | `devanonima@mail.com`         | devAnonima: acepta mensajes y notificaciones |
| COLABORADORA | `ana.perez@mail.com`          | Ana Pérez: no acepta mensajes                |
| COLABORADORA | `solointerna@mail.com`        | devSoloInterna: solo mensajes internos       |
| COLABORADORA | `lucia.gomez@mail.com`        | Lucía Gómez: React y Node                    |
| COLABORADORA | `martin.ruiz@mail.com`        | Martín Ruiz: Python y React                  |

También deja postulaciones y colaboraciones en todos los estados, creadas con las mismas reglas que
la API:

| Proyecto (colectivo)                           | Perfil              | Colaboradora     | Estado                         |
| ---------------------------------------------- | ------------------- | ---------------- | ------------------------------ |
| Sitio web institucional (Comedor Alegre)       | Frontend            | devAnonima       | ACEPTADA, anónima              |
| Sitio web institucional (Comedor Alegre)       | Frontend            | Lucía Gómez      | PENDIENTE                      |
| Sitio web institucional (Comedor Alegre)       | Frontend            | Martín Ruiz      | RECHAZADA                      |
| Sistema de gestión de donaciones (Almas)       | Tester (cupo 2)     | devSoloInterna   | ACEPTADA                       |
| Sistema de gestión de donaciones (Almas)       | Tester (cupo 2)     | Lucía Gómez      | FINALIZADA (se dio de baja)    |
| Sistema de gestión de donaciones (Almas)       | Analista de datos   | Ana Pérez        | PENDIENTE                      |
| Sistema de gestión de donaciones (Almas)       | Analista de datos   | Martín Ruiz      | CANCELADA                      |

El proyecto finalizado (App de inscripciones) no tiene colaboraciones.

Son cuentas de demo: si la seed se carga en producción, cualquiera que lea este README puede entrar
con ellas.

#### Seed grande (volumen para paginar y para el mapa)

```bash
npm run seed:grande                             # borra todo y carga la seed inicial + el volumen
docker compose up -d --build && docker compose exec app npm run seed:grande   # con Docker
SEED_SEMILLA=7 npm run seed:grande              # otra tanda de datos
```

Carga **todo lo de la seed inicial** (las cuentas y postulaciones de arriba, sin cambios, así Postman
sigue funcionando) y le suma:

| Qué               | Cantidad                                                                      |
| ----------------- | ----------------------------------------------------------------------------- |
| Habilidades       | 22 más (25 en total)                                                          |
| Colectivos        | 40 más: 34 con localidad (al menos uno por provincia) y 6 de alcance nacional |
| Colaboradoras     | 145 más, con 1 a 4 habilidades y distintas preferencias de contacto           |
| Proyectos         | 2 a 4 por colectivo nuevo; entre todos hay de los cuatro estados              |
| Postulaciones     | 0 a 4 por perfil, respetando el cupo; entre todas hay de los cinco estados    |
| Mensajes internos | 200 más, algunos leídos                                                       |

Con la semilla por defecto (2026) quedan, contando la seed inicial, 42 colectivos (7 nacionales),
150 colaboradoras, 115 proyectos (79 activos, 18 finalizados, 10 pausados y 8 cancelados),
439 postulaciones y 203 mensajes. Tarda unos 15 segundos.

Es **determinista**: con la misma semilla carga los mismos nombres, provincias, estados y cantidades,
para poder repetir capturas. Cambian los ids, las fechas de alta y las fechas relativas a hoy
(cierre de búsquedas y logros); los nombres de las localidades salen del snapshot de Geo vigente.
Todo pasa por los mismos schemas de Zod y services que la API (los colectivos y las colaboradoras se
dan de alta como en `POST /auth/registro`), con localidades reales del snapshot de Geo. La excepción
son los estados `PAUSADO` y `CANCELADO`: la API todavía no tiene cómo pasar un proyecto a esos
estados, así que la seed los asigna directo.

Cada colectivo y cada colaboradora nuevos tienen su cuenta, con la misma contraseña que las de demo.
Los emails usan `example.org`, un dominio reservado para ejemplos:

| Rol          | Email                                                         |
| ------------ | ------------------------------------------------------------- |
| ADMIN        | `admin@codigoavoluntad.org` (el de la seed inicial)           |
| COLECTIVO    | `colectivo01@example.org` … `colectivo40@example.org`         |
| COLABORADORA | `colaboradora001@example.org` … `colaboradora145@example.org` |

Los colectivos 01 a 34 tienen localidad y del 35 al 40 son de alcance nacional.

## Despliegue

Un único servidor en **DigitalOcean** con Docker, como propone el enunciado. Se levanta con
`docker-compose.prod.yml`:

| Servicio  | Qué hace                                                                     |
| --------- | ---------------------------------------------------------------------------- |
| `nginx`   | Única entrada desde afuera (80 y 443): HTTPS, sirve el front y pasa `/api`   |
| `app`     | La imagen del `Dockerfile`: la API (`/api`)                                  |
| `mongo`   | MongoDB con los datos en el volumen `mongo-data`. Sin puertos hacia afuera   |
| `certbot` | Renueva solo el certificado de Let's Encrypt                                 |

NGINX es el proxy reverso: maneja HTTPS (la cookie de sesión es `secure` y el navegador solo la
guarda por `https://`), sirve directo el bundle del front (`dist` de `vite build`, copiado en
`public/` del servidor) y le pasa a Express solo lo que empieza con `/api`.

La guía paso a paso (crear el servidor, dominio, certificado, variables, subir el front, seed, backups y
qué hacer si algo falla) está en [`docs/despliegue-digitalocean.md`](docs/despliegue-digitalocean.md).

### Configuración

Las variables van en el `.env` del servidor, nunca en el repositorio:

| Variable     | Valor                                                                    |
| ------------ | ------------------------------------------------------------------------ |
| `DOMINIO`    | el dominio del servidor (sin dominio propio: `IP-con-guiones.sslip.io`) |
| `JWT_SECRET` | un texto largo y aleatorio, distinto del de desarrollo                   |

`NODE_ENV=production` y la conexión a Mongo ya están en `docker-compose.prod.yml`. `CORS_ORIGIN` no
se define: el front y la API comparten origen. El health check es `/api/healthcheck`.

### Redesplegar

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

### Datos iniciales

La seed en producción se corre a mano dentro del contenedor, y **siempre `npm run seed`, nunca
`seed:reset` ni `seed:grande`**: los dos borran la base, y `seed:grande` además crea 185 cuentas con
la contraseña de demo. Con `NODE_ENV=production` los dos se niegan a correr salvo que se agregue
`SEED_PERMITIR_PRODUCCION=1`.

```bash
docker compose -f docker-compose.prod.yml exec app npm run seed
```

### Antes de una demo

La API de Geo Information está en el plan gratuito de Render y se duerme por inactividad. Conviene
despertarla unos minutos antes (abrir `https://geo-information.onrender.com`).

## Documentación de la API

La documentación se genera con `swagger-jsdoc` a partir de anotaciones `@openapi` sobre cada ruta
y está disponible, con el proyecto corriendo, en `http://localhost:3000/api/docs`. Es la fuente de
verdad de cada endpoint: sus bodies, respuestas y códigos de error.

Tests automáticos evitan que se desactualice: los ejemplos de body se validan contra los schemas
reales, cada ruta de Express tiene que estar documentada y los métodos documentados tienen que
coincidir con los que la API admite.

En [`postman/`](postman/) está la colección de Postman con los casos de uso principales,
incluyendo los casos de error.

### Endpoints

Todas las rutas van con el prefijo `/api` (por ejemplo, `GET /api/proyectos`).

| Recurso        | Endpoints                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------- |
| Colectivos     | `GET` y `POST /colectivos`, `GET` y `PATCH /colectivos/:id`, `GET /colectivos/:id/proyectos`        |
| Habilidades    | `GET` y `POST /habilidades`, `GET /habilidades/:id`                                                 |
| Colaboradoras  | `GET` y `POST /colaboradoras`, `GET` y `PATCH /colaboradoras/:id`                                   |
| Contacto       | `GET /colaboradoras/:id/contacto`                                                                   |
| Mensajes       | `GET` y `POST /colaboradoras/:id/mensajes`, `GET /colaboradoras/:id/mensajes/no-leidos`, `PATCH /colaboradoras/:id/mensajes/:mensajeId` |
| Proyectos      | `GET` y `POST /proyectos`, `GET` y `PATCH /proyectos/:id`                                           |
| Perfiles       | `GET` y `POST /proyectos/:id/perfiles`, `GET`, `PATCH` y `DELETE /proyectos/:id/perfiles/:perfilId` |
| Logros         | `GET` y `POST /proyectos/:id/logros`, `GET`, `PATCH` y `DELETE /proyectos/:id/logros/:logroId`      |
| Colaboraciones | `GET /colaboraciones`, `GET /colaboraciones/:id` (el alta es una postulación)                       |
| Postulaciones  | `GET` y `POST /proyectos/:id/postulaciones`, `PATCH /proyectos/:id/postulaciones/:postulacionId`, `GET /colaboradoras/:id/postulaciones`, `PATCH /colaboradoras/:id/postulaciones/:postulacionId` |
| Autenticación  | `POST /auth/registro`, `GET /auth/email-disponible`, `POST /auth/login`, `GET /auth/yo`, `POST /auth/logout` |
| Sistema        | `GET /healthcheck`                                                                                  |

Los ids son UUID que genera el dominio al crear cada entidad (por ejemplo
`6acabe06-9094-416c-a1ca-bc7c41000000`). El `_id` de MongoDB nunca sale de la capa de repositorios.

Los `PATCH` de colaboradoras, perfiles y logros cambian solo los campos enviados, con las mismas
validaciones que al crear; un body sin campos es un `400`.

### Convenciones de la API

| Código              | Cuándo                                                                                                                                                         |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `200`, `201`, `204` | Lectura o actualización; creación (devuelve el recurso creado en el body); borrado                                                                             |
| `400`               | Datos inválidos, campos desconocidos o ids mal formados                                                                                                        |
| `404`               | No existe el recurso de la URL                                                                                                                                 |
| `405`               | El método no está permitido en esa ruta; el header `Allow` lista los válidos                                                                                   |
| `409`               | Conflicto de estado: proyecto finalizado, habilidad duplicada, perfil con colaboraciones, o el proyecto cambió por otro pedido mientras se procesaba este      |
| `422`               | La petición está bien formada pero no se puede procesar: un id del body no existe, la colaboradora no cubre el perfil o los consentimientos son inconsistentes |
| `502`               | Falló la API externa de Geo                                                                                                                                    |
| `503`               | El snapshot de Geo todavía no se cargó (Geo estaba caído al arrancar)                                                                                          |

Un id inexistente en la URL es un `404`; en el body, un `422`.

### Postulaciones

Una postulación es una `Colaboracion` con estado: nace `PENDIENTE` y termina en uno de los estados
finales. Los cambios son un `PATCH` con el nuevo `estado` en el body, según quién los pida:

| Quién         | Ruta                                              | `estado` admitido                |
| ------------- | ------------------------------------------------- | -------------------------------- |
| Colaboradora  | `POST /proyectos/:id/postulaciones`               | (crea la postulación `PENDIENTE`) |
| Colectivo     | `PATCH /proyectos/:id/postulaciones/:postulacionId` | `ACEPTADA`, `RECHAZADA`, `FINALIZADA` |
| Colaboradora  | `PATCH /colaboradoras/:id/postulaciones/:postulacionId` | `CANCELADA`, `FINALIZADA`    |

- `ACEPTADA` respeta el cupo del perfil (si está completo, `409`). La verificación es segura ante
  aceptaciones simultáneas: el cupo nunca se supera.
- `RECHAZADA` y `FINALIZADA` son permanentes: la persona no puede volver a postularse al proyecto.
  `CANCELADA` (retirar una pendiente) sí lo permite.
- `FINALIZADA` es la desanotación y vale para los dos lados (`bajaPor` dice cuál). Sirve sobre una
  aceptada, acepta un `motivo` opcional, libera el cupo, quita el acceso al contacto y cancela las
  otras postulaciones pendientes de la persona en ese proyecto.
- Finalizar el proyecto (`PATCH /proyectos/:id` con `FINALIZADO`) cierra lo que seguía en pie, con
  `bajaPor: CIERRE_DEL_PROYECTO`: las aceptadas quedan `FINALIZADA` (siguen figurando como
  participación y el colectivo pierde el acceso al contacto) y las pendientes, `CANCELADA` (no
  `RECHAZADA`: nadie las evaluó).
  Si ese cierre queda a medias (un error de Mongo), el colectivo igual pierde el acceso al
  contacto, y volver a finalizar (`PATCH` con solo `estado: FINALIZADO`) cierra lo que haya
  quedado en pie y responde `200`. Con cualquier otro cambio, un proyecto finalizado responde `409`.
- Quién se postula lo decide la persona: en `GET /proyectos/:id/postulaciones` (y en la respuesta de
  sus cambios de estado) cada una trae `postulante` con las habilidades y la presentación, y
  `colaboradora` (id y nombre visible) **desde que se postula si no es anónima**. Si es anónima, el
  colectivo la evalúa **a ciegas**: `colaboradora: null` mientras está pendiente, rechazada o
  cancelada, y la ve recién al aceptarla (también después de la baja). En lo público, `anonima`
  oculta la identidad siempre. El contacto llega solo al aceptar, sea anónima o no.
- La colaboradora que se postula sale de la sesión, no del body. Una postulación que no es del
  proyecto o de la colaboradora de la URL responde `404`.
- Ya no hay alta directa: `POST /colaboraciones` se quitó (responde `405`). Anotaba a cualquier
  colaboradora ya aceptada, sin pasar por el colectivo, y con eso le daba acceso a su contacto.

### Colaboraciones públicas y datos de contacto

`GET /proyectos/:id` y `GET /colaboradoras/:id` (y sus listados) traen `colaboraciones`: las de
quienes participan (`ACEPTADA`) o participaron (`FINALIZADA`). Las postulaciones pendientes,
rechazadas o canceladas quedan entre la persona y el colectivo.

- En el **proyecto**, una colaboración anónima figura igual que las demás, con `colaboradora: null`.
- En el **perfil de la colaboradora**, las anónimas no figuran: ahí dirían justamente quién la hizo.
  Ella las ve todas en `GET /colaboradoras/:id/postulaciones`.
- `GET /colaboraciones` y `GET /colaboraciones/:id` siguen el mismo criterio: solo participaciones,
  las anónimas con `colaboradora: null` y sin `motivoBaja` ni `bajaPor`. Una postulación por id
  responde `404`, igual que una inexistente.

El perfil es público y de los medios de contacto solo muestra el tipo. El valor está en
`GET /colaboradoras/:id/contacto`, que pide sesión (`401`) y solo responde a:

| Quién                                                                      | Respuesta |
| -------------------------------------------------------------------------- | --------- |
| La propia colaboradora                                                     | `200`     |
| El colectivo dueño de un proyecto en curso donde ella tiene una `ACEPTADA` | `200`     |
| Ese colectivo con la postulación pendiente, rechazada o ya finalizada      | `403`     |
| Ese colectivo, si el proyecto ya está finalizado                           | `403`     |
| Otra colaboradora, otro colectivo o un admin                               | `403`     |

Una colaboradora inexistente es un `404` (antes que el `403`: los perfiles son públicos).

Las búsquedas son filtros de la colección por habilidades, que se envían como una lista JSON de
códigos:

- `GET /colaboradoras?habilidades=["desarrollo_web_react"]` devuelve las colaboradoras que tienen
  al menos una de esas habilidades. Para buscar candidatas para un perfil, el cliente envía los
  códigos de las habilidades requeridas del perfil (los obtiene con
  `GET /proyectos/:id/perfiles/:perfilId`).
- `GET /proyectos?habilidades=["desarrollo_web_react"]&estado=ACTIVO` devuelve los proyectos que
  requieren al menos una de esas habilidades en algún perfil. Para buscar proyectos para una
  colaboradora, el cliente envía los códigos de sus habilidades.

Un código que no existe no es un error: simplemente no coincide con nada.

Los proyectos de un colectivo (la pantalla "Mis proyectos") se piden con
`GET /colectivos/:id/proyectos`, que admite los mismos filtros y la misma paginación que
`GET /proyectos`. Es pública como el resto
de las lecturas; un colectivo inexistente es un `404` y uno sin proyectos, una página vacía.

Los listados se paginan con `pagina` y `limite`, por ejemplo
`GET /proyectos?habilidades=["desarrollo_web_react"]&pagina=2&limite=5`. Si no se envían, se
devuelve la primera página de 10. El límite máximo es 50.

La respuesta trae los resultados de la página junto con los datos para navegar:

```json
{
  "resultados": [ { "id": "...", "titulo": "..." } ],
  "pagina": 2,
  "limite": 5,
  "total": 12,
  "totalPaginas": 3
}
```

`total` es la cantidad de elementos que cumplen el filtro (sin paginar), así el cliente sabe si hay
más páginas sin tener que pedirlas.

## Notificaciones por medios externos

Cuando un colectivo le envía un mensaje interno a una colaboradora
(`POST /colaboradoras/:id/mensajes`), el sistema puede replicarlo por alguno de los medios de
contacto que ella registró: email, WhatsApp o SMS.

### Consentimientos

Se definen al registrarse (`POST /colaboradoras`) y se cambian con `PATCH /colaboradoras/:id`.

| Campo                          | Qué habilita                                                                                                                    |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `aceptaMensajesInternos`       | Recibir mensajes dentro de la plataforma                                                                                        |
| `aceptaNotificacionesExternas` | Además, recibir la réplica por sus medios de contacto. Exige aceptar mensajes internos y tener al menos un medio registrado     |
| `medioPreferido`               | Tipo de medio (`EMAIL`, `WHATSAPP` o `SMS`) por el que se intenta primero. Opcional; tiene que ser un tipo que tenga registrado |

### Cómo se elige el medio

Se usa **un solo medio por mensaje**. Primero el preferido y, si el envío falla, los demás en
el orden `EMAIL` → `WHATSAPP` → `SMS` (dentro de un mismo tipo, en el orden de registro). Se
corta en el primero que funciona.

Si fallan todos, el mensaje interno **igual se guarda**: la entrega externa no puede tirar abajo
el mensaje. El resultado queda en `envioExterno`:

```json
"envioExterno": {
  "estado": "ENVIADA",
  "intentos": [
    { "medio": "WHATSAPP", "estado": "FALLIDO", "fecha": "2026-10-12T14:00:01.000Z" },
    { "medio": "EMAIL", "estado": "ENVIADO", "fecha": "2026-10-12T14:00:01.000Z" }
  ]
}
```

`estado` es `NO_APLICA` si no hubo réplica (no aceptó lo externo), `ENVIADA` si algún medio la
entregó o `FALLIDA` si fallaron todos. Los intentos **nunca incluyen el valor del contacto**.

### Errores

| Código | Cuándo                                                                                                        |
| ------ | ------------------------------------------------------------------------------------------------------------- |
| `422`  | Al enviar: la colaboradora no aceptó mensajes internos, o aceptó lo externo pero no tiene medios              |
| `422`  | Al editar: el estado resultante es inconsistente (externo sin interno, sin medios, o preferido no registrado) |
| `400`  | Al registrarse con esas mismas inconsistencias                                                                |

### Envíos simulados

Por ahora no se contacta a ningún proveedor real. El notificador solo deja en el log una línea
como `[SIMULADO] WHATSAPP -> ***101 (42 caracteres)`, con el contacto enmascarado.

Para probar el fallback se puede forzar que ciertos tipos de medio fallen con la variable
`NOTIFICADOR_FALLAN` (tipos separados por coma):

```bash
# Docker
NOTIFICADOR_FALLAN=WHATSAPP docker compose up --build

# Local: en el archivo .env (hay un modelo en .env.example)
NOTIFICADOR_FALLAN=WHATSAPP
```

Con la seed cargada (`npm run seed:reset`), `devAnonima` acepta mensajes y notificaciones
externas con WhatsApp como preferido. Enviándole un mensaje con `NOTIFICADOR_FALLAN=WHATSAPP`
se ve el fallback a email. `devSoloInterna` solo acepta mensajes internos (`NO_APLICA`) y Ana
Pérez no acepta nada (`422`).

## Tests

```bash
npm test
```

- `tests/services/` — unitarios de cada service, con sus dependencias mockeadas
- `tests/integracion/` — services con repositorios reales, para verificar que las capas encajan
- `tests/schemas/` — validaciones de entrada con Zod
- `tests/middlewares/` — manejo de errores y métodos no permitidos
- `tests/domain/` — métodos propios de las entidades
- `tests/dtos/` — respuestas de la API
- `tests/notificadores/` — notificadores simulados y su registro
- `tests/http/` — la API por HTTP (códigos de estado y header `Allow`)
- `tests/docs/` — la documentación Swagger: ejemplos contra los schemas reales y rutas documentadas

## Arquitectura

```
src/
├── routes/         mapean URL + verbo a un controller
├── controllers/    capa de presentación: traducen HTTP ↔ dominio
├── schemas/        validación de la entrada con Zod
├── services/       lógica de negocio y orquestación de casos de uso
├── repositories/   persistencia en MongoDB con Mongoose (schemas en repositories/schemas)
├── domain/         entidades del dominio y sus enums
├── dtos/           representación de salida hacia el cliente
├── errors/         errores tipificados
├── clients/        cliente de la API de Geo Information, su snapshot en memoria y el refresh
├── config/         conexión a MongoDB
├── notificadores/  envío simulado por medios externos
├── docs/           documentación
├── middlewares/    manejo de errores, rutas inexistentes y métodos no permitidos
└── seed/           datos iniciales de prueba
```

### Modelo de dominio

Las reglas de negocio viven en la capa de servicios, pero las entidades
conservan métodos que consultan o modifican su propio estado —
`estaFinalizado()`, `finalizar()`, `nombreVisible`. Es un híbrido consciente
entre el modelo anémico y el enriquecido: mover esas consultas al service
habría implicado repetir la comparación contra la representación interna del
estado en cada lugar que la necesite.

### Manejo de errores

Los controllers validan la entrada con Zod. Los services lanzan errores
tipificados (subclases de `AppError`) que no conocen códigos HTTP.
Un único middleware traduce cada error a una respuesta con el formato:

    { "status": "fail", "codigo": "CUPO_COMPLETO", "message": "...", "timestamp": "..." }

`status` vale `fail` para errores 4xx y `error` para 5xx. Los errores de
validación agregan `errores[]` con el detalle de cada campo.

`codigo` es el identificador estable del error: el cliente decide por él y no por el texto de
`message`, que puede cambiar. Los códigos están en `src/errors/codigos.js` y cada clase de error
declara el suyo. Cambiar o borrar uno rompe el contrato con el front.

- `400`: `DATOS_INVALIDOS`, `JSON_INVALIDO`, `PEDIDO_INVALIDO`
- `401`: `NO_AUTENTICADO`, `CREDENCIALES_INVALIDAS`
- `403`: `SIN_PERMISO`
- `404`: `NO_ENCONTRADO`
- `405`: `METODO_NO_PERMITIDO`
- `409`: `PROYECTO_FINALIZADO`, `BUSQUEDA_CERRADA`, `CUPO_COMPLETO`, `CUPO_MENOR_QUE_ACEPTADAS`,
  `PERFIL_CON_COLABORACIONES`, `EMAIL_EN_USO`, `HABILIDAD_DUPLICADA`,
  `ESTADO_COLABORACION_INVALIDO`, `COLABORACION_MODIFICADA`, `PROYECTO_MODIFICADO`
- `409` (postulación no permitida, según el motivo): `POSTULACION_EN_CURSO`,
  `POSTULACION_RECHAZADA`, `POSTULACION_DADA_DE_BAJA`
- `422`: `HABILIDAD_INCOMPATIBLE`, `REFERENCIA_INEXISTENTE`, `FECHA_DE_CIERRE_VENCIDA`,
  `MENSAJERIA_NO_ACEPTADA`, `MEDIO_PREFERIDO_NO_REGISTRADO`, `SIN_MEDIOS_DE_CONTACTO`,
  `SIN_IDENTIFICACION`, `CONSENTIMIENTO_INCONSISTENTE`
- `5xx`: `SERVICIO_EXTERNO`, `SNAPSHOT_NO_DISPONIBLE`, `ERROR_INTERNO`

### Flujo asíncrono

Repositories, services y controllers devuelven Promises. Express 5 deriva cualquier rechazo de un
handler `async` al manejador de errores, así que los controllers pueden no usar `try/catch`
(algunos, como los de proyectos, todavía lo hacen con `next(error)`, y es equivalente).

#### Diagrama de clases

```mermaid
classDiagram
    class Colectivo {
        +string id
        +string nombre
        +string descripcion
        +Ubicacion ubicacion
        +TipoColectivo tipoColectivo
    }

    class Ubicacion {
        +string provinciaId
        +string provinciaNombre
        +string localidadId
        +string localidadNombre
        +string municipioId
        +string municipioNombre
        +esNacional() boolean
    }

    class Proyecto {
        +string id
        +string titulo
        +string descripcion
        +Estado estado
        +string colectivoId
        +Perfil[] perfiles
        +Colaboracion[] colaboraciones
        +Logro[] logros
        +string enlaceSistema
        +string enlaceCodigoFuente
        +cargarColaboracion(colaboracion)
        +cargarPerfil(perfil)
        +buscarPerfil(perfilId) Perfil
        +quitarPerfil(perfilId)
        +cargarLogro(logro)
        +buscarLogro(logroId) Logro
        +quitarLogro(logroId)
        +finalizar()
        +estaFinalizado() boolean
        +porcentajeActual() number
    }

    class Perfil {
        +string id
        +string descripcion
        +Habilidad[] habilidadesRequeridas
        +Habilidad[] habilidadesOpcionales
        +Compromiso compromiso
        +Modalidad[] modalidades
        +esCubiertoPor(colaboradora) boolean
    }

    class Logro {
        +string id
        +Date fecha
        +number porcentajeConcrecion
        +string descripcion
    }

    class Colaboradora {
        +string id
        +string nombre
        +string apellido
        +string nickname
        +string cuentaGithub
        +string cuentaGitlab
        +string presentacion
        +MedioDeContacto[] mediosDeContacto
        +boolean aceptaMensajesInternos
        +boolean aceptaNotificacionesExternas
        +TipoMedioDeContacto medioPreferido
        +Pronombre[] pronombres
        +Habilidad[] habilidades
        +Colaboracion[] colaboraciones
        +nombreVisible() string
        +cargarColaboracion(colaboracion)
        +puedeRecibirMensajes() boolean
        +puedeRecibirNotificacionesExternas() boolean
        +tieneMediosDeContacto() boolean
        +consentimientoExternoCoherente() boolean
        +mediosEnOrdenDeEnvio() MedioDeContacto[]
    }

    class Colaboracion {
        +string id
        +Proyecto proyecto
        +Perfil perfil
        +Colaboradora colaboradora
        +Date fechaInicio
        +boolean anonima
    }

    class MensajeInterno {
        +string id
        +string colectivoId
        +string colaboradoraId
        +string proyectoId
        +string perfilId
        +string contenido
        +Date fecha
        +boolean leido
        +IntentoDeEnvio[] intentosDeEnvio
        +marcarLeido()
        +marcarNoLeido()
        +perteneceA(colaboradoraId) boolean
        +registrarIntento(intento)
        +estadoEntregaExterna() EstadoEntregaExterna
    }

    class IntentoDeEnvio {
        +TipoMedioDeContacto tipoMedio
        +EstadoDeEnvio estado
        +Date fecha
        +fueExitoso() boolean
    }

    class MedioDeContacto {
        +TipoMedioDeContacto tipo
        +string valor
    }

    class Habilidad {
        +string id
        +string titulo
        +string codigo
        +string descripcion
    }

    class Compromiso {
        +UnidadCompromiso unidad
        +number cantidad
    }

    class Pronombre {
        +TipoPronombre pronombre
        +string otroPronombre
        +esOtroPronombre() boolean
    }

    class Estado {
        <<enumeration>>
        ACTIVO
        FINALIZADO
        PAUSADO
        CANCELADO
    }

    class Modalidad {
        <<enumeration>>
        GRATUITA
        CON_INCENTIVO
        CONTRATACION_EVENTUAL
    }

    class TipoColectivo {
        <<enumeration>>
        FUNDACION
        ASOCIACION_BARRIAL
        ONG
        ASAMBLEA
    }

    class UnidadCompromiso {
        <<enumeration>>
        HORAS_TOTALES
        HORAS_SEMANALES
        HORAS_MENSUALES
    }

    class TipoPronombre {
        <<enumeration>>
        EL
        ELLA
        ELLE
        OTRO
    }

    class EstadoDeEnvio {
        <<enumeration>>
        ENVIADO
        FALLIDO
    }

    class EstadoEntregaExterna {
        <<enumeration>>
        NO_APLICA
        ENVIADA
        FALLIDA
    }

    class TipoMedioDeContacto {
        <<enumeration>>
        EMAIL
        WHATSAPP
        SMS
    }

    Colectivo "1" *-- "0..1" Ubicacion

    Proyecto "*" --> "1" Colectivo : colectivoId
    Proyecto "1" *-- "1..*" Perfil
    Proyecto "1" *-- "0..*" Logro
    Perfil "1" *-- "1" Compromiso
    Perfil "*" o-- "1..*" Habilidad : requeridas
    Perfil "*" o-- "*" Habilidad : opcionales

    Colaboradora "*" o-- "*" Habilidad : posee
    Colaboradora "1" *-- "*" Pronombre
    Colaboradora "1" *-- "0..*" MedioDeContacto

    Colaboracion "*" --> "1" Proyecto
    Colaboracion "*" --> "1" Colaboradora
    Colaboracion "*" --> "1" Perfil

    MensajeInterno "*" --> "1" Colaboradora : destinataria
    MensajeInterno "*" --> "1" Colectivo : remitente
    MensajeInterno "*" --> "1" Perfil : sobre
    MensajeInterno "1" *-- "0..*" IntentoDeEnvio
    MensajeInterno "*" --> "1" Proyecto : sobre

    Proyecto ..> Estado
    Perfil ..> Modalidad
    Colectivo ..> TipoColectivo
    Compromiso ..> UnidadCompromiso
    Pronombre ..> TipoPronombre
    MedioDeContacto ..> TipoMedioDeContacto
    Colaboradora ..> TipoMedioDeContacto : medioPreferido
    IntentoDeEnvio ..> EstadoDeEnvio
    IntentoDeEnvio ..> TipoMedioDeContacto
    MensajeInterno ..> EstadoEntregaExterna
```

### Persistencia

Las entidades se guardan en MongoDB con Mongoose. Cada repositorio convierte los documentos en
entidades de dominio, de modo que los services y el dominio no conocen a Mongoose. La conexión
está en `src/config/mongo.js`.

Los datos de la API de Geo Information no se guardan en la base. Las localidades viven en un
snapshot en memoria (`src/clients/geo.snapshot.js`) que se arma así:

- `geo.client.js` pide el árbol completo de provincias y lo aplana en localidades por id.
- `geo.refresh.js` define la política de refresh: carga el snapshot al arrancar y lo renueva con un
  cron (`GEO_REFRESH_CRON`, por defecto todos los días a las 3). Si un refresh falla se conserva el
  snapshot anterior.
- `geo.snapshot.js` guarda las localidades en memoria y deja un respaldo en un archivo JSON
  (`GEO_SNAPSHOT_ARCHIVO`, por defecto `data/geo-snapshot.json`). El respaldo solo se lee al
  arrancar si Geo no responde.
- `ubicaciones.service.js` es el único que lee el snapshot: resuelve una `localidadId` a una
  `Ubicacion`, o falla con un `400` si la localidad no existe. Al leer un colectivo, también le
  completa los nombres.

De cada colectivo se guardan solo los ids de su ubicación; los nombres de provincia, municipio y
localidad se buscan en el snapshot cada vez que se devuelve el colectivo.

Si Geo está caído al arrancar y no hay respaldo, el servidor levanta igual: crear un colectivo con
`localidadId`, o consultar uno que tenga ubicación, responde `503` hasta que el cron logre cargar
el snapshot.

### Documentos

Cada documento guarda el `id` de dominio (UUID generado por la entidad, con índice único), y las
referencias entre colecciones usan ese `id`. MongoDB agrega además su `_id`, que es un detalle
interno: los mappers no lo leen y ni la API ni el dominio lo conocen. Los `populate` unen por `id`
mediante virtuals (`localField` + `foreignField: 'id'`). En los ejemplos se omite el `_id`.

`habilidades`

```json
{
  "id": "6acabe06-9094-416c-a1ca-bc7c3a000000",
  "titulo": "Desarrollo Web React",
  "codigo": "desarrollo_web_react",
  "descripcion": "Construcción de interfaces con React"
}
```

`colectivos` — la ubicación va embebida, sin `id`: es un value object. Solo guarda los ids; los
nombres se buscan en el snapshot de Geo al leer.

```json
{
  "id": "6acabe06-9094-416c-a1ca-bc7c41000000",
  "nombre": "Comedor Alegre",
  "descripcion": "Comedor infantil que funciona todos los días",
  "tipoColectivo": "ASOCIACION_BARRIAL",
  "ubicacion": {
    "provinciaId": "14",
    "municipioId": "140077",
    "localidadId": "1401401002"
  }
}
```

Sin `ubicacion`, el alcance del colectivo es nacional.

`proyectos` — perfiles y logros embebidos, con `id` propio porque se direccionan
desde la URL y las colaboraciones los referencian.

```json
{
  "id": "6acac68c-7b83-40d6-a5d3-e05e5e000000",
  "titulo": "Sitio web institucional",
  "descripcion": "Necesitamos una web para difundir la causa",
  "estado": "ACTIVO",
  "colectivoId": "6acabe06-9094-416c-a1ca-bc7c41000000",
  "enlaceSistema": "https://comedoralegre.org",
  "enlaceCodigoFuente": "https://github.com/comedoralegre/web",
  "perfiles": [
    {
      "id": "6acac68c-7b83-40d6-a5d3-e05e5f000000",
      "descripcion": "Desarrollo del frontend",
      "compromiso": { "unidad": "HORAS_SEMANALES", "cantidad": 10 },
      "modalidades": ["GRATUITA"],
      "habilidadesRequeridasIds": ["6acabe06-9094-416c-a1ca-bc7c3a000000"],
      "habilidadesOpcionalesIds": []
    }
  ],
  "logros": [
    {
      "id": "6acac68c-7b83-40d6-a5d3-e05e60000000",
      "descripcion": "Primera versión publicada",
      "porcentajeConcrecion": 30,
      "fecha": "2026-09-14T12:00:00.000Z"
    }
  ]
}
```

El porcentaje de avance no se guarda: se calcula a partir del último logro.

`colaboradoras` — pronombres y medios de contacto embebidos; las habilidades,
referenciadas.

```json
{
  "id": "6acabe06-9094-416c-a1ca-bc7c55000000",
  "nombre": "Ana",
  "apellido": "Pérez",
  "nickname": "devAnonima",
  "cuentaGithub": "anaperez",
  "presentacion": "Backend con ganas de colaborar",
  "pronombres": [{ "pronombre": "ELLA" }],
  "mediosDeContacto": [
    { "tipo": "WHATSAPP", "valor": "1122334455" },
    { "tipo": "EMAIL", "valor": "ana@mail.com" }
  ],
  "aceptaMensajesInternos": true,
  "aceptaNotificacionesExternas": true,
  "medioPreferido": "WHATSAPP",
  "habilidadIds": ["6acabe06-9094-416c-a1ca-bc7c3a000000"]
}
```

`colaboraciones` — colección propia: crecen sin límite y las comparten un proyecto
y una colaboradora, así que ninguno de los dos puede ser su dueño.

```json
{
  "id": "6acac684-1bc8-4276-a06d-21e6c6000000",
  "proyectoId": "6acac68c-7b83-40d6-a5d3-e05e5e000000",
  "perfilId": "6acac68c-7b83-40d6-a5d3-e05e5f000000",
  "colaboradoraId": "6acabe06-9094-416c-a1ca-bc7c55000000",
  "fechaInicio": "2026-09-20T14:30:00.000Z",
  "anonima": false
}
```

La relación se guarda completa aunque sea anónima: es el DTO el que decide no
exponer a la colaboradora.

`mensajes` — colección propia por el mismo motivo. Los intentos de envío van
embebidos y **nunca guardan el valor del medio de contacto**, solo su tipo.

```json
{
  "id": "6acad122-7b83-40d6-a5d3-e05e9a000000",
  "colectivoId": "6acabe06-9094-416c-a1ca-bc7c41000000",
  "colaboradoraId": "6acabe06-9094-416c-a1ca-bc7c55000000",
  "proyectoId": "6acac68c-7b83-40d6-a5d3-e05e5e000000",
  "perfilId": "6acac68c-7b83-40d6-a5d3-e05e5f000000",
  "contenido": "Nos interesa tu perfil, ¿coordinamos una charla?",
  "fecha": "2026-10-12T14:00:01.000Z",
  "leido": false,
  "intentosDeEnvio": [
    { "tipoMedio": "WHATSAPP", "estado": "FALLIDO", "fecha": "2026-10-12T14:00:01.000Z" },
    { "tipoMedio": "EMAIL", "estado": "ENVIADO", "fecha": "2026-10-12T14:00:01.000Z" }
  ]
}
```

## Mejoras pendientes

- **Paginación y ordenamiento** del resto de los listados (colectivos, habilidades, colaboraciones
  y mensajes), que hoy devuelven la colección completa.
- **Errores con `application/problem+json`** (RFC 9457): hoy tienen un formato propio
  (`status`, `message`, `timestamp`).
- **Reglas del proyecto:** al quitar un perfil no se valida que quede al menos uno, y se pueden
  cargar o editar logros en un proyecto finalizado.
- **Formato:** unos 28 archivos de la base no cumplen `npm run format:check`.
- **Notificaciones externas reales:** hoy el envío es simulado.
