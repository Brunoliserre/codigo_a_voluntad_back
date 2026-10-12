# Código a Voluntad — Backend

Trabajo Práctico Integrador — Desarrollo de Software — UTN FRBA — 2C 2026
**Grupo 7**

Plataforma que vincula colectivos que necesitan desarrollar software con
personas colaboradoras del ámbito del desarrollo.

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
docker compose up --build
```

Levanta la API en `http://localhost:3000` y MongoDB. Los datos persisten en el volumen
`mongo-data`.

### Local

Hace falta una instancia de MongoDB. La más simple es la del compose, que la expone en el
puerto 27018:

```bash
docker compose up -d mongo
cp .env.example .env        # PORT, MONGO_URI, GEO_API_URL, NOTIFICADOR_FALLAN
npm install
npm run dev
```

La API queda en `http://localhost:3000`. El endpoint `/healthcheck` verifica que el servicio esté
operativo.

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

## Documentación de la API

La documentación se genera con `swagger-jsdoc` a partir de anotaciones `@openapi` sobre cada ruta
y está disponible, con el proyecto corriendo, en `http://localhost:3000/api-docs`. Es la fuente de
verdad de cada endpoint: sus bodies, respuestas y códigos de error.

Tests automáticos evitan que se desactualice: los ejemplos de body se validan contra los schemas
reales, cada ruta de Express tiene que estar documentada y los métodos documentados tienen que
coincidir con los que la API admite.

En [`postman/`](postman/) está la colección de Postman con los casos de uso principales,
incluyendo los casos de error.

### Endpoints

| Recurso | Endpoints |
|---|---|
| Colectivos | `GET` y `POST /colectivos`, `GET /colectivos/:id` |
| Habilidades | `GET` y `POST /habilidades`, `GET /habilidades/:id` |
| Colaboradoras | `GET` y `POST /colaboradoras`, `GET` y `PATCH /colaboradoras/:id` |
| Mensajes | `GET` y `POST /colaboradoras/:id/mensajes`, `PATCH /colaboradoras/:id/mensajes/:mensajeId` |
| Proyectos | `GET` y `POST /proyectos`, `GET` y `PATCH /proyectos/:id` |
| Perfiles | `GET` y `POST /proyectos/:id/perfiles`, `GET` y `DELETE /proyectos/:id/perfiles/:perfilId` |
| Logros | `GET` y `POST /proyectos/:id/logros`, `DELETE /proyectos/:id/logros/:logroId` |
| Colaboraciones | `GET` y `POST /colaboraciones`, `GET /colaboraciones/:id` |
| Sistema | `GET /healthcheck` |

Los ids son `ObjectId` de MongoDB (24 caracteres hexadecimales).

### Convenciones de la API

| Código | Cuándo |
|---|---|
| `200`, `201`, `204` | Lectura o actualización; creación (con el header `Location`, salvo logros y mensajes, que no tienen `GET` propio); borrado |
| `400` | Datos inválidos, campos desconocidos o ids mal formados |
| `404` | No existe el recurso de la URL |
| `405` | El método no está permitido en esa ruta; el header `Allow` lista los válidos |
| `409` | Conflicto de estado: proyecto finalizado, habilidad duplicada |
| `422` | La petición está bien formada pero no se puede procesar: un id del body no existe, la colaboradora no cubre el perfil o los consentimientos son inconsistentes |
| `502` | Falló la API externa de Geo |

Un id inexistente en la URL es un `404`; en el body, un `422`.

Las búsquedas de candidatos se piden con filtros que empiezan con `potencialesPara`:

- `GET /proyectos?potencialesParaColaboradoraId=:id` devuelve los proyectos activos que tienen
  algún perfil que esa colaboradora puede cubrir.
- `GET /colaboradoras?potencialesParaProyectoId=:id&potencialesParaPerfilId=:id` (siempre juntos)
  devuelve las colaboradoras que cubren ese perfil.

No son filtros de pertenencia: no devuelven los proyectos de una colaboradora ni las
colaboradoras de un proyecto.

## Notificaciones por medios externos

Cuando un colectivo le envía un mensaje interno a una colaboradora
(`POST /colaboradoras/:id/mensajes`), el sistema puede replicarlo por alguno de los medios de
contacto que ella registró: email, WhatsApp o SMS.

### Consentimientos

Se definen al registrarse (`POST /colaboradoras`) y se cambian con `PATCH /colaboradoras/:id`.

| Campo | Qué habilita |
|---|---|
| `aceptaMensajesInternos` | Recibir mensajes dentro de la plataforma |
| `aceptaNotificacionesExternas` | Además, recibir la réplica por sus medios de contacto. Exige aceptar mensajes internos y tener al menos un medio registrado |
| `medioPreferido` | Tipo de medio (`EMAIL`, `WHATSAPP` o `SMS`) por el que se intenta primero. Opcional; tiene que ser un tipo que tenga registrado |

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

| Código | Cuándo |
|---|---|
| `422` | Al enviar: la colaboradora no aceptó mensajes internos, o aceptó lo externo pero no tiene medios |
| `422` | Al editar: el estado resultante es inconsistente (externo sin interno, sin medios, o preferido no registrado) |
| `400` | Al registrarse con esas mismas inconsistencias |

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
- `tests/http/` — la API por HTTP (códigos de estado, headers `Location` y `Allow`)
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
├── clients/        cliente de la API de Geo Information y su snapshot en memoria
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

    { "status": "fail", "message": "...", "timestamp": "..." }

`status` vale `fail` para errores 4xx y `error` para 5xx. Los errores de
validación agregan `errores[]` con el detalle de cada campo.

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

    Proyecto "1" *-- "1..*" Perfil
    Proyecto "1" *-- "0..*" Logro
    Perfil "1" *-- "1" Compromiso
    Perfil "*" o-- "1..*" Habilidad : requeridas
    Perfil "*" o-- "*" Habilidad : opcionales

    Colaboradora "*" o-- "*" Habilidad : posee
    Colaboradora "1" *-- "*" Pronombre
    Colaboradora "1" *-- "0..*" MedioDeContacto

    Proyecto "1" o-- "*" Colaboracion : cargarColaboracion()
    Colaboradora "1" o-- "*" Colaboracion : cargarColaboracion()
    Colaboracion "*" --> "1" Perfil

    MensajeInterno "*" --> "1" Colaboradora : destinataria
    MensajeInterno "*" --> "1" Colectivo : remitente
    MensajeInterno "*" --> "1" Perfil : sobre
    MensajeInterno "1" *-- "0..*" IntentoDeEnvio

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

Los datos de la API de Geo Information no se guardan en la base: cada localidad consultada queda
en un snapshot en memoria (`src/clients/geo.snapshot.js`) para no volver a pedirla al servicio
externo mientras la aplicación esté levantada.

## Mejoras pendientes

- **Paginación y ordenamiento** de los listados, que hoy devuelven la colección completa.
- **Errores con `application/problem+json`** (RFC 9457): hoy tienen un formato propio
  (`status`, `message`, `timestamp`).
- **Medios de contacto en las respuestas:** los DTOs de colaboradoras y de colaboraciones
  devuelven el valor de los medios de contacto, que según el dominio son privados (#16).
- **Reglas del proyecto:** al quitar un perfil no se valida que quede al menos uno ni que no tenga
  colaboraciones, y se pueden cargar logros en un proyecto finalizado.
- **Código sin usar:** `buscarPotencialesColaboradoras` en `proyecto.controller.js` no tiene ruta.
- **Formato:** unos 28 archivos de la base no cumplen `npm run format:check`.
- **Notificaciones externas reales:** hoy el envío es simulado.
