# Código a Voluntad — API

Plataforma que conecta **colectivos y organizaciones sociales** que necesitan software con **personas
desarrolladoras** que quieren colaborar de forma voluntaria. Los colectivos publican proyectos con los perfiles
que buscan (frontend, testing, análisis de datos…) y un cupo para cada uno. Las colaboradoras se postulan y el
colectivo arma su equipo.

Este repo es la **API REST**. El front está en
[codigo_a_voluntad_front](https://github.com/Brunoliserre/codigo_a_voluntad_front).

Trabajo Práctico Integrador de **Desarrollo de Software** (UTN FRBA, 2.º cuatrimestre de 2026), hecho en equipo.

## Demo

| Qué                   | Dónde                                                       |
| --------------------- | ----------------------------------------------------------- |
| App                   | https://codigo-a-voluntad-front.vercel.app                  |
| API (healthcheck)     | https://codigo-a-voluntad-back.onrender.com/api/healthcheck |
| Documentación Swagger | https://codigo-a-voluntad-back.onrender.com/api/docs        |

La API está en el plan gratuito de Render y se duerme si nadie la usa. La primera visita puede tardar cerca de un
minuto.

Cuentas de prueba, todas con la contraseña `demo1234`:

| Rol          | Email                     |
| ------------ | ------------------------- |
| Colectivo    | `laura@comedoralegre.org` |
| Colaboradora | `lucia.gomez@mail.com`    |

## Stack

**Node.js 22** · **Express 5** · **MongoDB** con Mongoose · **Zod** · **JWT** en cookie httpOnly · **Jest** con
`mongodb-memory-server` · **Swagger** (OpenAPI 3) · **Docker** · **GitHub Actions**

Desplegada en **Render** (API, con Docker) y **MongoDB Atlas** (base de datos).

## Lo más interesante

- **Arquitectura en capas.** Rutas → controllers → services → repositories, con un dominio que no sabe nada de
  Express ni de Mongoose. Los repositorios convierten los documentos en entidades de dominio.
- **Reglas de negocio con concurrencia.** Postularse, aceptar, rechazar o dar de baja respetan el cupo de cada
  perfil aunque lleguen dos pedidos a la vez. Si los datos cambiaron mientras tanto, la API responde
  `409 COLABORACION_MODIFICADA` en lugar de pisar el cambio.
- **Errores con contrato estable.** Los services lanzan errores tipificados que no conocen HTTP, y un único
  middleware los traduce. Cada respuesta de error trae un `codigo` estable (`CUPO_COMPLETO`,
  `EMAIL_EN_USO`, …). El front decide por ese código y no por el texto del mensaje.
- **Integración resiliente con una API externa.** Las localidades salen de una API de geografía que puede estar
  dormida o caída. La API guarda una copia en memoria, la renueva con un cron, deja un respaldo en disco y sigue
  funcionando si el servicio externo no responde.
- **Notificaciones con fallback.** Un mensaje interno se puede replicar por email, WhatsApp o SMS (simulados).
  Primero se intenta el medio preferido y, si falla, los siguientes. El mensaje se guarda aunque fallen todos.
- **Documentación que no se desactualiza.** Hay tests que validan los ejemplos de Swagger contra los schemas
  reales y que fallan si una ruta de Express no está documentada.
- **97 archivos de tests**: unitarios, de integración con MongoDB en memoria y HTTP. Lint, formato y tests
  corren en CI en cada PR.

## Cómo correrlo

Con Docker:

```bash
cp .env.example .env   # completar JWT_SECRET
docker compose up --build
docker compose exec app npm run seed   # datos de prueba
```

La API queda en `http://localhost:3000/api` y la documentación en `http://localhost:3000/api/docs`.

Para generar un `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Tests: `npm test`. No necesitan una base de datos: levantan una en memoria.

## Documentación

- [Documentación técnica completa](docs/documentacion-tecnica.md): endpoints, reglas de postulación, modelo de
  dominio, persistencia, diagrama de clases y decisiones de diseño.
- [Colección de Postman](postman/) con los casos de uso principales y sus errores.
- [Despliegue original en DigitalOcean](docs/despliegue-digitalocean.md): un servidor con Docker Compose, NGINX y
  HTTPS con Let's Encrypt.

## Equipo

- **Bruno Liserre** ([@Brunoliserre](https://github.com/Brunoliserre))
- **Nicolás Delorte** ([@ndelorte](https://github.com/ndelorte))
- **Tomás Masia** ([@TomasMasia](https://github.com/TomasMasia))

Con el acompañamiento de la cátedra, en particular **María Belén Tripodi** y **Facundo Semmartin**.

### Mi parte en este repo

Integración con la API de geografía y su snapshot, el flujo completo de postulaciones y colaboraciones (estados,
cupos y concurrencia), paginación y ordenamiento de los listados, los códigos de error estables, la seed y el CI.
