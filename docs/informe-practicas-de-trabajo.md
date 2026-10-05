# Informe: prácticas y protocolos de trabajo para el equipo

> **Estado:** propuesta. No se implementó nada de lo que describe este documento.
> **Fecha:** 2026-09-21
> **Para quién:** cualquier integrante del equipo que vaya a tomar tareas de este repositorio. Es autocontenido: no requiere conocimientos previos más allá de este proyecto.
> **Cómo leerlo:** el [Resumen](#1-resumen) alcanza para decidir. Cada práctica de la [sección 4](#4-prácticas-propuestas) explica qué es, por qué conviene, cómo se hace y cómo se comprueba. Los [anexos](#anexos) traen los archivos listos para copiar.

---

## Índice

1. [Resumen](#1-resumen)
2. [Punto de partida](#2-punto-de-partida)
3. [Principios](#3-principios)
4. [Prácticas propuestas](#4-prácticas-propuestas)
5. [Plan de adopción por fases](#5-plan-de-adopción-por-fases)
6. [Qué no conviene adoptar por ahora](#6-qué-no-conviene-adoptar-por-ahora)
7. [Riesgos y cómo reducirlos](#7-riesgos-y-cómo-reducirlos)
8. [Cómo se verificó este informe](#8-cómo-se-verificó-este-informe)
9. [Glosario](#9-glosario)
10. [Anexos](#anexos)

---

## 1. Resumen

Hoy el repositorio funciona bien, pero **la calidad depende de que cada persona se acuerde de correr las verificaciones**. Con más gente tocando el código en paralelo, eso se rompe: alguien sube código sin formatear, otro desactiva un test para que "pase", otro cambia el formato de una respuesta sin avisar.

La idea de fondo es simple: **que las reglas las haga cumplir una máquina, no la memoria de las personas**, y que lo que el equipo acuerda quede escrito en el repositorio.

| # | Práctica | Para qué sirve | Esfuerzo | Prioridad |
|---|---|---|---|---|
| 4.1 | Scripts estándar (`lint`, `format`, `check`) | Un solo comando para verificar todo | Bajo | **Alta** |
| 4.2 | Limpieza inicial (formato, `.DS_Store`, finales de línea) | Partir de un repo limpio para poder exigir reglas | Bajo | **Alta** |
| 4.3 | Hooks de git versionados | Frenar el error antes de que llegue al repositorio | Bajo | **Alta** |
| 4.4 | Integración continua (CI) | La barrera que no se puede saltear | Bajo | **Alta** |
| 4.5 | Convención de ramas, commits y PRs | Historia legible y revisiones más fáciles | Bajo | Media |
| 4.6 | Plantillas de PR y de issue | Que nadie olvide qué informar | Bajo | **Alta** |
| 4.7 | `AGENTS.md` y `CLAUDE.md` | Que las reglas del proyecto las conozcan personas y asistentes de IA | Medio | **Alta** |
| 4.8 | Protocolo de trabajo por tarea | Saber cuánta verificación corresponde a cada cambio | Bajo | Media |
| 4.9 | Control de alcance | Evitar PRs que mezclan varias cosas | Bajo | Media |
| 4.10 | Registro de decisiones | No perder el "por qué" de cada decisión | Medio | Media |
| 4.11 | Uso responsable de IA | Evitar los errores más comunes al usar asistentes | Bajo | Media |
| 4.12 | Chequeos automáticos de arquitectura | Detectar violaciones de reglas que hoy se ven "a ojo" | Medio | Baja |
| 4.13 | Etiquetas de evidencia en los reportes | Distinguir lo comprobado de lo supuesto | Bajo | Baja |
| 4.14 | Definición de "hecho" | Criterio común para cerrar una tarea | Bajo | Media |
| 4.15 | Opcionales (cobertura mínima, recordatorios, etc.) | Refuerzos si el equipo los quiere | Bajo | Baja |

**Recomendación central:** hacer las prácticas de prioridad alta en **un solo PR de infraestructura**, mergeado a `dev` **antes** de que el resto del equipo empiece sus tareas. El orden interno del PR importa (ver [sección 5](#5-plan-de-adopción-por-fases)).

---

## 2. Punto de partida

Datos comprobados sobre el estado del repositorio al escribir este informe. **Corresponden a la rama `correcciones_entrega1`** (tareas T1 a T3, todavía no integradas a `dev`): en `dev` los números son otros, por ejemplo tenía 71 tests en lugar de 175.

| Tema | Estado hoy |
|---|---|
| Stack | Node 22, Express 5 (ESM), Zod 4, Jest 30, ESLint 10, Prettier 3 |
| Scripts en `package.json` | Solo `test` y `dev`. **No existen `lint` ni `format`** |
| Tests | 175 tests, se ejecutan en menos de un segundo |
| Cobertura | 94 % de líneas, 97 % de ramas, 93 % de funciones |
| ESLint | 0 errores y 0 advertencias sobre todo el repo |
| Prettier | **31 archivos de `src/` y `tests/` no cumplen** el formato (37 si se incluye todo el repo: YAML, JSON y `README.md`) |
| `.DS_Store` | **Está versionado** en git y no figura en `.gitignore` |
| Tests desactivados | Ninguno (no hay `.only`, `.skip`, `xit`, `xdescribe`) |
| Automatización | No hay CI, ni hooks de git, ni plantillas de PR o issue |
| Documentos de reglas | No hay `AGENTS.md`, `CLAUDE.md`, `.editorconfig` ni `.gitattributes` |
| Docker | `Dockerfile` con `node:22-alpine` que instala con `npm ci --omit=dev` |

Además, durante las correcciones de las tareas T1 a T3 el equipo ya tomó decisiones importantes que hoy **solo viven en mensajes de commit y en conversaciones** (ver [4.10](#410-registro-de-decisiones)).

---

## 3. Principios

Todo lo que sigue se apoya en cinco ideas. Si una práctica no las respeta, conviene descartarla.

1. **La máquina verifica, la persona decide.** Formato, lint y tests los chequea un programa. Las personas se concentran en revisar el diseño.
2. **Fallar rápido y lo más cerca posible de quien escribe.** Un error que aparece en tu computadora cuesta segundos. El mismo error descubierto en la revisión de un compañero cuesta horas.
3. **Dos barreras, no una.** Los hooks locales ayudan pero se pueden saltear. La integración continua es la barrera que no se saltea.
4. **Cambios chicos y de un solo tema.** Una PR que hace una cosa se revisa bien. Una que hace cinco se aprueba sin mirar.
5. **Lo acordado se escribe en el repositorio.** Si una regla o una decisión solo está en el chat, la próxima persona que llegue la va a romper sin saberlo.

---

## 4. Prácticas propuestas

### 4.1 Scripts estándar

**Qué es.** Agregar a `package.json` comandos con nombre fijo para las verificaciones, y declarar la versión de Node.

**Por qué.** Hoy no hay un comando para pasar el lint ni el formato. Sin eso no se pueden armar hooks ni CI, y cada persona corre las herramientas de una manera distinta.

**Cómo.**

```json
{
  "scripts": {
    "test": "node --experimental-vm-modules node_modules/jest/bin/jest.js",
    "dev": "node src/server.js",
    "lint": "eslint . --max-warnings=0",
    "format": "prettier --write src tests",
    "format:check": "prettier --check src tests",
    "check": "npm run lint && npm run format:check && npm test"
  },
  "engines": { "node": ">=22" }
}
```

- `npm run check` es **el comando que se corre antes de abrir cualquier PR**: lint, formato y tests en uno.
- Agregar también un archivo `.nvmrc` con el número `22`, para quien use `nvm`.
- El formato se acota a `src tests` a propósito: los YAML, JSON y Markdown del repo también incumplen hoy, y formatearlos generaría cambios ruidosos que no aportan.

**Cómo comprobarlo.** `npm run check` termina con código 0. Probado en una copia del repositorio: lint pasa, formato pasa tras la limpieza de 4.2, y los 175 tests pasan.

### 4.2 Limpieza inicial

**Qué es.** Un conjunto de cambios **mecánicos** (sin lógica) que dejan el repositorio en un estado desde el cual se pueden exigir reglas.

**Por qué.** Si se activa `format:check` con 31 archivos sin formatear, **falla desde el primer día** y todo el mundo empieza a saltearlo. Hay que limpiar primero.

**Cómo.** En este orden, cada paso en su propio commit:

1. **Formatear con Prettier.** `npm run format` sobre `src` y `tests`. En la prueba realizada cambió 31 archivos (94 líneas agregadas, 63 quitadas) y los 175 tests siguieron pasando.
2. **Sacar `.DS_Store` del repositorio:** `git rm --cached .DS_Store`, y agregar `.DS_Store` al `.gitignore`.
3. **`.gitattributes`**, para que todos usen el mismo fin de línea aunque trabajen en sistemas distintos:

   ```gitattributes
   * text=auto eol=lf
   ```

4. **`.editorconfig`**, para que los editores respeten el mismo estilo:

   ```ini
   root = true

   [*]
   charset = utf-8
   end_of_line = lf
   indent_style = space
   indent_size = 2
   insert_final_newline = true
   trim_trailing_whitespace = true
   ```

**Consejo.** Anotar el hash del commit de formato en un archivo `.git-blame-ignore-revs` (una línea por commit). GitHub lo usa para que `git blame` no atribuya cada línea al commit de formato, y localmente se activa con `git config blame.ignoreRevsFile .git-blame-ignore-revs`.

**Advertencia.** Este cambio toca muchos archivos. Hay que **mergearlo rápido y avisar al equipo** para que actualicen sus ramas (`git pull --rebase`), o generará conflictos.

### 4.3 Hooks de git versionados

**Qué es.** Un *hook* es un script que git ejecuta automáticamente en ciertos momentos (por ejemplo, justo antes de crear un commit). Si el script falla, git cancela la operación.

**Por qué.** Detectar en la computadora de quien escribe el código un archivo mal formateado, un error de lint o un test roto, antes de que llegue a la revisión.

**Cómo.** Tres piezas (el contenido completo está en el [Anexo B](#anexo-b-hooks-de-git)):

1. **`.githooks/pre-commit`:** corre ESLint y Prettier solo sobre los archivos JS del commit, y después todos los tests.
2. **`.githooks/commit-msg`** (opcional): valida que el mensaje siga la convención de 4.5.
3. **Instalación automática:** un script `prepare` en `package.json` que le dice a git dónde están los hooks. npm lo ejecuta solo cada vez que alguien hace `npm install`, así **nadie tiene que acordarse de instalarlos**:

   ```json
   "prepare": "node -e \"try{require('child_process').execSync('git config core.hooksPath .githooks',{stdio:'ignore'})}catch(e){}\""
   ```

**Por qué el `prepare` es así y no más simple.** Se probó de tres maneras en un directorio sin `.git` (que es lo que pasa dentro del build de Docker de este repo):

| Variante de `prepare` | Resultado fuera de un repositorio git |
|---|---|
| `git config core.hooksPath .githooks` directo | **Falla** (código 128) |
| `node scripts/instalar-hooks.js` | **Falla** (código 1): el `Dockerfile` solo copia `package*.json` antes de instalar, así que ese archivo no existe |
| `node -e` con `try/catch` (el propuesto) | **Pasa** (código 0) |

**Verificación obligatoria.** El `Dockerfile` instala con `npm ci --omit=dev`, y npm puede ejecutar `prepare` durante esa instalación. No se pudo comprobar aquí (sin acceso a red). Después de agregar el script, **correr una vez `docker build -t prueba .`** y confirmar que termina bien.

**Qué hace y qué no hace.** En la prueba con seis escenarios:

| Escenario | Resultado |
|---|---|
| Archivo JS sin formatear | Commit **bloqueado** por Prettier |
| Archivo JS con error de ESLint (variable sin usar) | Commit **bloqueado** por ESLint |
| Cambio que rompe un test | Commit **bloqueado** por Jest |
| Cambio limpio en JS | Permitido, en aproximadamente 1 segundo |
| Cambio solo en el `README` | Permitido |
| Cualquiera de los anteriores con `git commit --no-verify` | **Permitido:** los hooks se pueden saltear |

Por eso los hooks **no reemplazan** a la integración continua (4.4): son una ayuda, no una garantía.

**Notas.** En Windows, git ejecuta los hooks con su propio intérprete de comandos, pero **esto no se probó**. Si `chmod +x` no está disponible, usar `git update-index --chmod=+x .githooks/pre-commit`. Si la suite de tests llegara a tardar más de unos pocos segundos, conviene mover los tests a un hook `pre-push` y dejar en `pre-commit` solo lint y formato.

### 4.4 Integración continua (CI)

**Qué es.** Un servicio (en este caso GitHub Actions) que, en cada PR, corre las verificaciones en una máquina limpia y muestra el resultado en la propia PR.

**Por qué.** Es la barrera que no se puede saltear con `--no-verify`. También detecta el clásico "en mi computadora funciona".

**Cómo.** Un solo workflow, `.github/workflows/ci.yml` (contenido en el [Anexo C](#anexo-c-workflow-de-ci)): instala dependencias con `npm ci`, y corre lint, chequeo de formato y tests. Buenas prácticas incluidas:

- **Permisos mínimos** (`contents: read`): el workflow solo necesita leer el código.
- **Cancelación de corridas repetidas:** si llega un commit nuevo a la misma rama, se cancela la corrida anterior.
- **Caché de dependencias** para acelerar.
- **Misma versión de Node que el `Dockerfile`** (22).

**Activarlo de verdad: protección de ramas.** El workflow solo informa. Para que **bloquee** el merge hay que configurarlo en GitHub (lo puede hacer únicamente quien tenga permisos de administrador del repositorio): *Settings → Branches → Add rule* sobre `dev` y `main`, marcando:

- Exigir Pull Request antes de mergear.
- Exigir que pasen los *status checks* (elegir el job `verificar`; normalmente aparece en la lista recién después de haberse ejecutado una vez).
- Exigir al menos 1 aprobación.

**Cómo comprobarlo.** El YAML del anexo se validó sintácticamente, pero **no se ejecutó en GitHub**. La primera vez hay que abrir una PR de prueba y ver que aparezca el check.

**Refuerzo opcional.** Fijar las acciones por hash de commit en lugar de por etiqueta (`actions/checkout@<hash>`), para evitar que una versión cambie por debajo. Es una mejora de seguridad que se puede hacer más adelante.

### 4.5 Convención de ramas, commits y PRs

**Qué es.** Un acuerdo sobre cómo nombrar ramas y mensajes, y qué tamaño debe tener una PR.

**Por qué.** Hoy los nombres de ramas y de commits varían mucho, y eso dificulta leer la historia y saber de qué trata cada PR.

**Ramas.** `tipo/descripcion-corta`, en minúsculas y con guiones.

```text
feature/patch-proyectos
fix/orden-de-errores-en-colaboracion
docs/informe-practicas
chore/limpieza-de-formato
```

**Commits.** Formato `tipo(alcance): descripción`, en español, en tiempo presente, con el asunto en 72 caracteres o menos.

| Tipo | Cuándo se usa |
|---|---|
| `feat` | Funcionalidad nueva |
| `fix` | Corrección de un error |
| `refactor` | Cambio interno que no altera el comportamiento |
| `test` | Agregar o modificar tests |
| `docs` | Solo documentación |
| `chore` | Tareas de mantenimiento (formato, dependencias, configuración) |
| `ci` | Cambios en la integración continua |

Ejemplos:

```text
refactor(colectivo): devolver Promises en repository, service y controller
fix(colaboracion): informar primero el proyecto si faltan ambos
test(proyecto): cubrir finalizar un proyecto ya finalizado
docs: agregar informe de prácticas de trabajo
```

Un hook `commit-msg` (opcional, Anexo B) puede exigirlo. Se probó con siete mensajes: acepta los que siguen el formato y los merges automáticos, y rechaza los que no.

**Pull Requests.**

- **Un tema por PR.** Si la descripción necesita la palabra "además", probablemente sean dos PRs.
- **Tamaño orientativo:** menos de unas 400 líneas cambiadas. Si es más grande, hacerlo en pasos con un commit por paso.
- **Título** con el mismo formato que un commit.
- **Cada PR se revisa por al menos otra persona** antes de mergear.

**Decisión del equipo.** Al mergear, hay dos opciones:

| Opción | Ventaja | Contra |
|---|---|---|
| *Squash and merge* | Historia de `dev` corta y legible | Se pierden los commits intermedios de cada tarea |
| *Merge commit* | Se conserva el detalle paso a paso | Historia más larga |

Ambas sirven. Lo importante es elegir una y no mezclarlas.

### 4.6 Plantillas de PR y de issue

**Qué es.** Formularios que GitHub muestra automáticamente al abrir una PR o una issue.

**Por qué.** Garantizan que siempre se informe lo mismo (qué cambia, cómo se comprobó, qué riesgos hay) y recuerdan los pasos que suelen olvidarse.

**Cómo.** Dos archivos (contenido en los anexos D y F):

- `.github/pull_request_template.md`: qué cambia y por qué, cómo se verificó, y un checklist de cierre.
- `.github/ISSUE_TEMPLATE/tarea.md`: alcance, criterio de "hecho", dependencias.

**Cómo comprobarlo.** Los archivos son texto plano y siguen el formato documentado de GitHub, pero **no se vieron renderizados**. Abrir una PR de prueba tras mergearlos.

### 4.7 `AGENTS.md` y `CLAUDE.md`

**Qué es.** `AGENTS.md` es un archivo en la raíz que describe las reglas del proyecto para **cualquier asistente de IA** (y sirve igual como guía para personas nuevas). Es un formato de convención que muchas herramientas leen. `CLAUDE.md` es el archivo que lee Claude Code; puede contener una sola línea que incorpore el otro: `@AGENTS.md`. (Es lo que indica la documentación de Claude Code que conocemos; conviene que cada uno lo verifique con su versión.)

**Por qué.** Un asistente que no conoce las reglas del proyecto hace lo razonable **en general**, no lo que este proyecto decidió. Por ejemplo, escribiría un controller con `try/catch` y `async/await`, cuando el equipo acordó otra forma. Un archivo corto que lo diga evita esa clase de desvío.

**Qué debe contener** (y qué no):

| Sí | No |
|---|---|
| Las reglas de arquitectura que **no se deben romper** | Un manual completo del proyecto |
| Los comandos exactos de verificación | Explicaciones largas que ya están en el README |
| Cómo se trabaja una tarea, paso a paso | Datos que cambian seguido |
| Qué requiere aprobación antes de hacerse | Cosas que ya impone el lint o un test |

**Cómo mantenerlo sano.**

- **Corto:** apuntar a unas 100 líneas. Un archivo enorme no se lee entero y se desactualiza.
- **Versionado:** un número de versión al principio, y cada cambio en **su propio PR** con revisión de una persona. Así nadie lo modifica de pasada para justificar un atajo.
- **Con comandos que funcionan:** verificar que cada comando citado corre.

Un borrador completo, adaptado a este repositorio, está en el [Anexo A](#anexo-a-borrador-de-agentsmd).

### 4.8 Protocolo de trabajo por tarea

**Qué es.** Una secuencia fija de pasos para cualquier tarea, y una forma de decidir **cuánta verificación** requiere cada cambio.

**Los seis pasos.**

```text
1. Entender     → qué se pide y qué NO se pide
2. Medir base   → correr npm run check ANTES de tocar nada, y anotar el resultado
3. Cambio mínimo→ hacer lo mínimo suficiente
4. Verificar    → correr npm run check y probar el caso real
5. Revisar      → releer el diff completo como si lo hubiera escrito otra persona
6. Reportar     → qué cambió, cómo se verificó, qué riesgos quedan
```

El paso 2 es el que más se omite y el más útil: si los tests ya fallaban antes de empezar, hay que saberlo para no cargarse la culpa (ni ocultarla).

**Tres niveles de cambio.**

| Nivel | Qué es | Verificación mínima |
|---|---|---|
| **Rápido** | Solo documentación, comentarios o formato. No cambia el comportamiento | `npm run check` |
| **Estándar** | Cambio funcional acotado: una función, un endpoint, una validación | Medir base + `npm run check` + probar el caso concreto por HTTP |
| **Estructural** | Cambia algo que otros dependen de: una ruta, el formato de una respuesta, un status code, una dependencia, la relación entre capas | Todo lo anterior + correr la colección de Postman antes y después + registrar la decisión (4.10) + avisar al equipo |

**Regla anti-rebaja.** El nivel lo define **el mayor impacto que se descubra**, no el tamaño del cambio ni la intención inicial. Un cambio de una línea que altera un status code es estructural. Si en el camino aparece más impacto, el nivel sube; nunca baja sin evidencia.

### 4.9 Control de alcance

**Qué es.** Regla: **una tarea autoriza solo los cambios necesarios para esa tarea.**

**Por qué.** Al leer código ajeno es tentador arreglar de paso lo que se ve mal. El problema es que ese cambio no fue pedido, no fue revisado con el mismo cuidado y hace el diff más difícil de leer.

**Qué hacer cuando se encuentra algo.**

| Situación | Acción |
|---|---|
| Bloquea la tarea actual | Arreglarlo, y decirlo explícitamente en la PR |
| No bloquea, pero es un error real | **Anotarlo** (issue con la etiqueta `hallazgo`) y seguir |
| Es una mejora de estilo u opinión | No tocarlo |
| Es un cambio de comportamiento "obvio" | Consultarlo antes: puede ser una decisión ya tomada |

**Excepción.** Si una tarea crea o mueve documentación, actualizar los índices y enlaces que la referencian es parte de la tarea, no una desviación.

### 4.10 Registro de decisiones

**Qué es.** Un archivo corto por cada decisión importante, que explica **qué se decidió, por qué y qué se descartó**. Es una práctica muy usada, conocida como *Architecture Decision Record* (ADR).

**Por qué.** El código dice **qué** hace. No dice por qué se eligió esa forma ni qué alternativas se evaluaron. Sin ese registro, la próxima persona cambia la decisión sin saber que ya se había pensado.

**Cuándo escribir uno.** Solo si se cumplen **las dos**:

1. ¿Es una decisión **nueva** (no la aplicación de algo ya decidido)?
2. ¿Es **significativa**: cuesta revertirla, afecta a varias capas, o cambia la API que ven los clientes?

Si alguna respuesta es no, alcanza con la descripción de la PR. Esta regla evita llenar la carpeta de documentos triviales.

**Estados.** `propuesta` → `aceptada` (la marca **una persona al aprobar la PR**, nunca quien la escribió) → eventualmente `reemplazada`. Un asistente de IA puede proponer uno, no aceptarlo.

**Dónde.** `docs/decisiones/NNN-titulo-corto.md` (plantilla y un ejemplo completo en el [Anexo E](#anexo-e-plantilla-de-registro-de-decisión)).

**Decisiones que ya se tomaron y hoy no están escritas.** Conviene registrarlas cuanto antes:

| Decisión | Resumen |
|---|---|
| Formato de error unificado | `{ status, message, timestamp }`, con `errores[]` (todos los problemas) en los errores de validación. `status` vale `fail` para 4xx y `error` para 5xx |
| Validación con Zod y `strictObject` | Los cuerpos rechazan campos no declarados (incluye las claves mal escritas). Los parámetros de URL no usan `strict` |
| Mensajes de validación en español | Locale de Zod en español, más helpers propios; el mensaje no repite el nombre del campo porque el handler lo antepone |
| Promises con `.then` y `return` | Repositories, services y controllers devuelven Promises; los controllers devuelven la cadena para que Express 5 derive los errores al handler |
| Secuencia en lugar de `Promise.all` | Cuando importa qué error se informa primero, se encadena en orden: con `Promise.all` el error depende del timing interno |
| Los ids los genera el repositorio | El cliente nunca los envía; `strictObject` los rechaza |
| Separación de tests | `tests/integracion/` para los que usan varias capas reales; `tests/services/` reservado para unitarios con mocks |

### 4.11 Uso responsable de IA

**Qué es.** Reglas de sentido común para trabajar con asistentes de IA sin que se conviertan en una fuente de errores.

**Principio central: quien abre la PR es responsable de cada línea, la haya escrito una persona o una IA.**

**Antipatrones frecuentes.**

| Antipatrón | Por qué es un problema | Alternativa |
|---|---|---|
| Aceptar código sin entenderlo | Introduce errores que nadie sabe explicar | Preguntarse qué hace, por qué, qué rompe si falla y qué test lo cubre |
| Pedir "hacé la tarea" en un solo paso | La IA inventa reglas de negocio y sale del alcance | Pedir primero un análisis y un plan; aprobarlo; recién entonces implementar |
| Pedir que "pase el test" | Puede debilitar el test en lugar de arreglar el código | Prohibido tocar tests para forzar un verde (ver Anexo A) |
| Cambios enormes | Imposibles de revisar | Un tema por PR, en pasos chicos |
| Confiar en "ya lo probé" | No es evidencia | Pedir el comando corrido y su resultado |
| Pegar datos reales o credenciales | Se filtran a un servicio externo | Usar siempre datos sintéticos |

**Checklist antes de abrir una PR** (incluido en la plantilla del Anexo D):

- Entiendo cada archivo que modifiqué y puedo explicar por qué.
- El cambio respeta el alcance de la tarea.
- No mezclé varias tareas.
- Corrí `npm run check` y pasa.
- No debilité ni desactivé ningún test.

### 4.12 Chequeos automáticos de arquitectura

**Qué es.** Tests que no prueban una funcionalidad sino **una regla del proyecto**. Por ejemplo: "todo controller devuelve una Promise".

**Por qué.** Hay reglas que hoy solo se cuidan mirando el código, y son fáciles de romper sin querer. Durante las correcciones se comprobó que un solo `return` olvidado en un controller deja un error sin manejar, y que a simple vista es difícil de ver. Un chequeo automático lo detecta.

**Reglas que se pueden verificar automáticamente en este repositorio.**

| Regla | Cómo se verifica |
|---|---|
| Todo controller devuelve una Promise y, cuando termina, la respuesta ya se envió | Llamar a cada handler con un `req`/`res` falsos y comprobar el retorno |
| Ninguna función de service o repository lanza una excepción síncrona: los errores son Promises rechazadas | Llamar con datos inválidos y comprobar que devuelve una Promise rechazada |
| No hay `try/catch` ni `next` en los controllers | Búsqueda de texto |
| Todo schema de cuerpo usa `strictObject` | Búsqueda de texto o importar y comprobar |
| No hay tests desactivados (`.only`, `.skip`, `xit`, `xdescribe`) | `grep` sobre `tests/` |
| No hay archivos del sistema versionados (`.DS_Store`) | `git ls-files` |

**Punto de partida.** Durante la tarea T3 se construyó una auditoría de este tipo que ejecuta las 56 funciones de las tres capas. Se comprobó que **detecta fallos**: contra el código original marcó 77 violaciones, y contra una copia con un `return` borrado a propósito señaló exactamente ese controller y además capturó el error sin manejar. Convertirla en un test permanente es una tarea de tamaño mediano.

### 4.13 Etiquetas de evidencia en los reportes

**Qué es.** Al informar (en una PR, en un diagnóstico), marcar **qué tan sólida es cada afirmación**.

| Etiqueta | Significa |
|---|---|
| `[OBSERVADO]` | Lo vi directamente en el código, la configuración o la historia de git |
| `[VERIFICADO]` | Lo comprobé ejecutando un comando o un test (y digo cuál) |
| `[INFERIDO]` | Lo deduzco de lo observado, pero no lo comprobé |
| `[PROPUESTO]` | Es una idea; **todavía no existe** |

**Regla de honestidad:** nunca presentar una propuesta o una inferencia como si fuera un hecho comprobado.

**Por qué.** Evita que una suposición se propague como verdad. Una descripción de PR que dice `[VERIFICADO] npm run check: 175 de 175` es más útil, y más fácil de auditar, que una que dice "funciona".

### 4.14 Definición de "hecho"

Una tarea está terminada solo si se cumple todo esto:

- [ ] `npm run check` pasa (lint, formato y tests).
- [ ] Se midió el estado base **antes** de empezar y no se ocultaron fallos preexistentes.
- [ ] No se debilitó, borró ni desactivó ningún test para poner verde el build.
- [ ] El cambio se probó de verdad (por ejemplo, con una petición HTTP real o la colección de Postman).
- [ ] Si cambió un contrato público (rutas, formato de respuesta, status codes): se actualizó la documentación de la API y la colección de Postman.
- [ ] Si se tomó una decisión significativa: hay un registro (4.10).
- [ ] La descripción de la PR dice qué cambia, cómo se verificó y qué riesgos quedan.
- [ ] Los hallazgos que no eran parte de la tarea quedaron anotados, no arreglados.

### 4.15 Opcionales

Refuerzos que se pueden sumar más adelante, si el equipo los quiere:

- **Cobertura mínima en Jest.** La cobertura actual ronda el 94 %. Un umbral global del 90 % evita que baje sin que nadie lo note. Se comprobó que el comando **falla** si no se cumple (con un umbral de 99 % terminó con código 1; con 90 % pasó):

  ```json
  {
    "scripts": {
      "test:coverage": "node --experimental-vm-modules node_modules/jest/bin/jest.js --coverage --coverageProvider=v8"
    },
    "jest": {
      "coverageThreshold": {
        "global": { "statements": 90, "branches": 90, "functions": 90, "lines": 90 }
      }
    }
  }
  ```

  Si se agrega, correrlo también en CI.
- **Recordatorios de PRs pendientes** en el canal de chat del equipo: un workflow programado que avise de las PRs sin movimiento hace más de 48 horas. Requiere crear un *webhook* y guardarlo como secreto del repositorio.
- **Actualizaciones automáticas de dependencias** con un archivo de configuración de Dependabot. No se probó.
- **Skills propios para Claude Code**, por ejemplo uno que guíe el protocolo de 4.8. Recién tiene sentido cuando el equipo use el protocolo a diario.
- **Un índice de "qué leer según la tarea"** en `docs/`, cuando la documentación crezca.

---

## 5. Plan de adopción por fases

### Fase 0: decisiones del equipo (30 minutos)

Ponerse de acuerdo en tres cosas antes de escribir nada:

1. ¿Los hooks se instalan con el `prepare` propuesto? (recomendado: sí, no suma dependencias).
2. ¿*Squash and merge* o *merge commit*? (ver 4.5).
3. ¿Se exige el formato de commits con el hook `commit-msg`? (recomendado: sí, pero es opcional).

### Fase 1: un PR de infraestructura a `dev` (1 a 2 horas)

**Debe mergearse antes de que el resto del equipo empiece sus tareas**, y **después** de integrar T1 a T3 a `dev`: la cantidad de archivos a formatear y los comandos de este informe se midieron sobre ese estado. Commits sugeridos, en este orden:

| # | Commit | Práctica |
|---|---|---|
| 1 | `chore: formatear src y tests con prettier` | 4.2 |
| 2 | `chore: ignorar .DS_Store y agregar .gitattributes y .editorconfig` | 4.2 |
| 3 | `chore: agregar scripts lint, format, format:check y check` | 4.1 |
| 4 | `chore: agregar hooks de git versionados` | 4.3 |
| 5 | `ci: agregar workflow de verificación` | 4.4 |
| 6 | `docs: agregar plantillas de PR e issue` | 4.6 |
| 7 | `docs: agregar AGENTS.md y CLAUDE.md` | 4.7 |

**Criterio de listo:** `npm run check` pasa en una copia recién clonada; el workflow corre en verde en la PR; un `docker build` termina bien; y una persona que no participó lo revisó.

### Fase 2: protección y convenciones (después del PR anterior)

- Activar la protección de ramas en GitHub (4.4). Requiere que el workflow se haya ejecutado al menos una vez.
- Publicar la convención de ramas y commits (4.5) y activar el hook `commit-msg` si se decidió.

**Criterio de listo:** un intento de mergear una PR con el CI en rojo queda bloqueado.

### Fase 3: consolidación (cuando haya tiempo)

- Registrar las decisiones ya tomadas (4.10).
- Convertir la auditoría de Promises en un chequeo permanente (4.12).
- Sumar la guía de uso de IA (4.11) y, si se quiere, la cobertura mínima (4.15).

---

## 6. Qué no conviene adoptar por ahora

| Práctica | Por qué no |
|---|---|
| Un `AGENTS.md` muy extenso (cientos de líneas) | Nadie lo lee entero y se desactualiza; alcanza con lo esencial |
| Pipelines de contenedores, publicación de imágenes o entornos de pre-producción | Este proyecto no despliega; el costo de mantenerlos supera el beneficio |
| Análisis estático con servicios externos | Requiere cuentas, secretos y mantenimiento. ESLint más un umbral de cobertura cubren lo esencial |
| Sitios de documentación generados | El `README` y la carpeta `docs/` alcanzan |
| Jerarquías de archivos de reglas anidados | Solo si una carpeta necesitara reglas propias; hoy no |
| Sistemas de etiquetado de evidencia con muchas categorías | Con las cuatro de 4.13 alcanza |
| Automatizar la asignación de revisores | Agrega complejidad y permisos; con un acuerdo de equipo alcanza |

---

## 7. Riesgos y cómo reducirlos

| Riesgo | Mitigación |
|---|---|
| El formateo masivo genera conflictos con ramas abiertas | Mergearlo rápido, avisar al equipo y pedir `git pull --rebase`. Hacerlo **antes** de que empiecen tareas nuevas |
| Los hooks se saltean con `--no-verify` | Es esperable: por eso existe el CI como segunda barrera |
| El script `prepare` rompe el build de Docker | Se usa la variante probada (`node -e` con `try/catch`) y se exige un `docker build` de comprobación |
| Los hooks se vuelven lentos | Hoy tardan cerca de 1 segundo. Si crecen, mover los tests a `pre-push` |
| Los hooks o comandos no andan igual en Windows | **No se probó en Windows.** La primera persona que use Windows debe verificarlo y anotar el resultado |
| Exceso de burocracia | Mantener `AGENTS.md` corto, aplicar la regla de dos preguntas para los registros de decisión y usar el nivel "rápido" cuando corresponda |
| La protección de ramas no se activa | Requiere permisos de administrador. Asignar explícitamente a una persona |
| GitHub Actions no está habilitado o consume minutos del plan | Verificar en la configuración del repositorio antes de contar con el CI |

---

## 8. Cómo se verificó este informe

Todo lo que dice "se probó" se ejecutó en una **copia descartable** del proyecto, sin modificar el repositorio real.

**Verificado:**

- Los scripts de 4.1: lint pasa; `format:check` falla antes de formatear y pasa después; `npm run check` pasa.
- El formateo masivo: 31 archivos, 94 líneas agregadas y 63 quitadas, con los 175 tests pasando antes y después.
- El hook `pre-commit` con seis escenarios (tres bloqueos, dos permisos, una omisión con `--no-verify`).
- El hook `commit-msg` con siete mensajes (cuatro permitidos, tres bloqueados).
- La instalación automática de hooks: `prepare` deja configurado `core.hooksPath`.
- Las tres variantes de `prepare` fuera de un repositorio git (una sola es segura).
- El YAML del workflow de CI: es sintácticamente válido.
- El umbral de cobertura: pasa con 90 % y falla con 99 %.
- Los datos de la sección 2 (cantidad de archivos, cobertura, tests, estado de lint y formato).

**No verificado (hay que comprobarlo al implementar):**

- Que el workflow corra bien **dentro de GitHub Actions**.
- Que `npm ci --omit=dev` ejecute `prepare` en el `Dockerfile` y que el build termine (`docker build`).
- El funcionamiento en **Windows**.
- Cómo se ven las plantillas de PR e issue en la interfaz de GitHub.
- La configuración de protección de ramas.
- La sugerencia de que `CLAUDE.md` pueda importar `AGENTS.md` con `@AGENTS.md` (depende de la versión de cada herramienta).

---

## 9. Glosario

| Término | Significado |
|---|---|
| **Hook (de git)** | Script que git ejecuta solo en ciertos momentos, como antes de un commit |
| **CI (integración continua)** | Servicio que corre las verificaciones automáticamente en cada PR |
| **Lint / linter** | Herramienta que detecta errores y malas prácticas en el código sin ejecutarlo (aquí, ESLint) |
| **Formateador** | Herramienta que reescribe el código con un estilo uniforme (aquí, Prettier) |
| **Estado base (baseline)** | El resultado de los tests **antes** de empezar a cambiar algo |
| **Protección de ramas** | Regla de GitHub que impide mergear si no se cumplen ciertas condiciones |
| **ADR / registro de decisión** | Documento corto que explica una decisión importante y sus alternativas |
| **PR (Pull Request)** | Pedido para incorporar cambios a una rama, que otras personas revisan |
| **Diff** | El conjunto de líneas que cambian en una PR o un commit |
| **Squash** | Juntar todos los commits de una PR en uno solo al mergear |
| **`--no-verify`** | Opción de `git commit` que saltea los hooks |
| **Contrato público** | Todo lo que ven y usan los clientes de la API: rutas, formatos de respuesta y códigos de estado |

---

## Anexos

### Anexo A: borrador de `AGENTS.md`

Es un punto de partida para editar y discutir con el equipo. Los comandos `npm run lint`, `format`, `format:check` y `check` existen recién después de aplicar 4.1.

````markdown
# AGENTS.md — Reglas de trabajo del repositorio

> Guía para personas y asistentes de IA. **Versión 1.0.0.**
> Este archivo se modifica únicamente en un PR propio, con la revisión de una persona.

## 1. Qué es este proyecto

API REST de la plataforma "Código a Voluntad", que vincula colectivos que necesitan
software con personas colaboradoras del ámbito del desarrollo.
Stack: Node 22, Express 5 (ESM), Zod, Jest. Los datos viven en memoria.

## 2. Comandos

| Comando | Para qué |
|---|---|
| `npm run dev` | Levantar el servidor |
| `npm test` | Correr los tests |
| `npm run lint` | Verificar ESLint |
| `npm run format` / `npm run format:check` | Formatear / verificar el formato |
| `npm run check` | **Todo lo anterior. Debe pasar antes de abrir una PR** |

## 3. Estructura y responsabilidades

Route → Controller → Service → Repository. No se saltean capas.

| Carpeta | Responsabilidad |
|---|---|
| `src/routes` | Asocia rutas HTTP con controllers |
| `src/controllers` | Valida la entrada, llama al service y responde. **Sin lógica de negocio** |
| `src/services` | Reglas de negocio |
| `src/repositories` | Acceso a los datos |
| `src/domain` | Entidades y sus reglas propias |
| `src/schemas` | Schemas de Zod (validación de la entrada) |
| `src/dtos` | Forma de las respuestas |
| `src/errors` y `src/middlewares` | Errores de negocio y manejo central de errores |

## 4. Reglas que no se rompen

1. **Controller:** valida con `schema.parse(...)`, llama al service y **devuelve la cadena** `.then`. Sin `try/catch`, sin `next`.
2. **Service:** contiene las reglas de negocio. Devuelve Promises. Los errores son `throw` de una subclase de `AppError` **dentro** de un `.then`. Nunca lanza una excepción síncrona.
3. **Repository:** devuelve `Promise.resolve(...)`. `_reset` y `cargarDatosIniciales` son síncronos (son de preparación).
4. **Promises:** en el código de la app se usa `.then` con `return`. `async/await` se permite solo en los tests.
5. **Orden de errores:** si importa cuál se informa primero, se encadena en secuencia. No se usa `Promise.all`.
6. **Validación:** los cuerpos usan `z.strictObject`. Los mensajes no repiten el nombre del campo. Los helpers comunes están en `src/schemas/comunes.schema.js`.
7. **Ids:** los genera el repositorio. Nunca se aceptan del cliente.
8. **Formato de error:** `{ status, message, timestamp }`; en validación se agrega `errores[]`. Códigos: 400 forma inválida, 404 no existe, 409 conflicto de estado, 422 regla de negocio.
9. **Seguridad:** prohibido incluir credenciales, tokens o datos personales reales en código, tests, logs o documentación.

## 5. Cómo se trabaja una tarea

1. Entender qué se pide y qué **no**.
2. Correr `npm run check` **antes de tocar nada** y anotar el resultado (estado base).
3. Hacer el cambio mínimo suficiente.
4. Correr `npm run check` y probar el caso real por HTTP.
5. Releer el diff completo.
6. Reportar: qué cambió, cómo se verificó y qué riesgos quedan.

**Niveles:** *rápido* (docs/formato), *estándar* (cambio funcional acotado) y *estructural* (cambia rutas, formato de respuesta, status codes, dependencias o la relación entre capas). Un cambio estructural requiere además correr la colección de Postman antes y después, registrar la decisión en `docs/decisiones/` y avisar al equipo. El nivel lo define el **mayor impacto descubierto**, no el tamaño del diff.

## 6. Control de alcance

- Una tarea autoriza solo los cambios necesarios para esa tarea.
- No hacer refactors "de paso". Si se encuentra un error que no bloquea la tarea, **anotarlo** (issue con etiqueta `hallazgo`) y seguir.
- No agregar dependencias sin justificarlo y sin aprobación previa.

## 7. Tests

- Los que usan varias capas reales van en `tests/integracion/`. Los unitarios, con mocks, en `tests/services/`.
- **Prohibido** debilitar aserciones, borrar o desactivar tests (`.only`, `.skip`, `xit`) ni tocar el lint o el CI para poner verde un build.
- Todo cambio de comportamiento lleva un test.

## 8. Decisiones

Se registra una decisión en `docs/decisiones/` solo si es **nueva** y **significativa** (costosa de revertir, afecta a varias capas o cambia la API). Un asistente de IA puede proponerla, pero **no la marca como aceptada**: eso lo hace una persona al aprobar el PR.

## 9. Git

- Ramas: `tipo/descripcion-corta`. Commits: `tipo(alcance): descripción`, en español.
- Un tema por PR. Se abre desde una rama contra `dev`, nunca directo a `dev` ni a `main`.

## 10. Al informar

Distinguir lo comprobado de lo supuesto: `[OBSERVADO]`, `[VERIFICADO]` (con el comando corrido), `[INFERIDO]`, `[PROPUESTO]`. No presentar una propuesta como un hecho.

## 11. Checklist de cierre

- [ ] `npm run check` pasa.
- [ ] Se midió el estado base y no se ocultaron fallos preexistentes.
- [ ] No se debilitaron tests.
- [ ] Se probó el caso real.
- [ ] Documentación de la API y colección de Postman actualizadas si cambió un contrato.
- [ ] Decisión registrada si correspondía.
- [ ] Hallazgos ajenos a la tarea anotados, no arreglados.
````

`CLAUDE.md` (una sola línea):

```markdown
@AGENTS.md
```

### Anexo B: hooks de git

**`.githooks/pre-commit`** (probado):

```sh
#!/bin/sh
# Se ejecuta antes de cada commit. Si algo falla, el commit se cancela.
set -e

ARCHIVOS_JS=$(git diff --cached --name-only --diff-filter=ACMR | grep -E '\.(js|mjs|cjs)$' || true)

if [ -n "$ARCHIVOS_JS" ]; then
  echo "→ ESLint sobre los archivos del commit..."
  echo "$ARCHIVOS_JS" | xargs npx eslint --max-warnings=0
  echo "→ Prettier sobre los archivos del commit..."
  echo "$ARCHIVOS_JS" | xargs npx prettier --check
fi

echo "→ Tests..."
npm test --silent
```

**`.githooks/commit-msg`** (opcional, probado):

```sh
#!/bin/sh
# Valida que el mensaje siga el formato: tipo(alcance opcional): descripción
# Ejemplo: feat(proyecto): agregar PATCH /proyectos/:id
PATRON='^(feat|fix|refactor|test|docs|chore|ci)(\([a-z0-9_-]+\))?: .{3,}$'
PRIMERA_LINEA=$(head -n 1 "$1")

# Los commits de merge y de revert se generan solos: se dejan pasar
case "$PRIMERA_LINEA" in
  Merge*|Revert*) exit 0 ;;
esac

if ! echo "$PRIMERA_LINEA" | grep -Eq "$PATRON"; then
  echo "✗ Mensaje de commit inválido: \"$PRIMERA_LINEA\""
  echo "  Formato: tipo(alcance): descripción   (tipos: feat, fix, refactor, test, docs, chore, ci)"
  echo "  Ejemplo: fix(colaboracion): informar primero el proyecto si faltan ambos"
  exit 1
fi
```

**Instalación automática** (en `package.json`, probada):

```json
"prepare": "node -e \"try{require('child_process').execSync('git config core.hooksPath .githooks',{stdio:'ignore'})}catch(e){}\""
```

Los archivos deben ser ejecutables. Si no lo son: `chmod +x .githooks/pre-commit .githooks/commit-msg`, o en Windows `git update-index --chmod=+x .githooks/pre-commit`.

Para saltear un hook en una emergencia: `git commit --no-verify`. El CI lo va a detectar igual.

### Anexo C: workflow de CI

`.github/workflows/ci.yml` (YAML validado, **no ejecutado en GitHub**):

```yaml
name: CI

on:
  pull_request:
    branches: [dev, main]
  push:
    branches: [dev, main]

# Si llega un commit nuevo a la misma rama, se cancela la corrida anterior
concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

# Permisos mínimos: el workflow solo necesita leer el código
permissions:
  contents: read

jobs:
  verificar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - name: Instalar dependencias
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Formato
        run: npm run format:check

      - name: Tests
        run: npm test
```

### Anexo D: plantilla de PR

`.github/pull_request_template.md` (propuesta):

```markdown
## Qué cambia y por qué

<!-- Una o dos frases. Enlazar la tarea o issue: Refs #N -->

## Nivel del cambio

- [ ] Rápido (docs, formato)
- [ ] Estándar (cambio funcional acotado)
- [ ] Estructural (rutas, formato de respuesta, status codes, dependencias, capas)

## Cómo se verificó

<!-- Pegar el comando y su resultado. Ejemplo: npm run check → 175 de 175 -->
<!-- Si tocó la API: qué petición se probó y qué respondió -->

## Checklist

- [ ] Entiendo cada archivo que modifiqué y puedo explicar por qué
- [ ] El cambio respeta el alcance de la tarea y no mezcla otras
- [ ] `npm run check` pasa
- [ ] No debilité ni desactivé ningún test
- [ ] Si cambió un contrato público: actualicé la documentación de la API y la colección de Postman
- [ ] Si tomé una decisión significativa: agregué un registro en `docs/decisiones/`
- [ ] Los hallazgos ajenos a la tarea quedaron anotados, no arreglados

## Riesgos y cosas a revisar con atención

<!-- Lo que un revisor debería mirar con más cuidado -->
```

### Anexo E: plantilla de registro de decisión

`docs/decisiones/NNN-titulo-corto.md`:

```markdown
# NNN — Título de la decisión

- **Estado:** propuesta | aceptada | reemplazada por NNN
- **Fecha:** AAAA-MM-DD
- **Quién decidió:** nombres

## Contexto

¿Qué problema o situación obliga a decidir? ¿Qué restricciones hay?

## Decisión

Qué se decidió, en una o dos frases claras.

## Alternativas consideradas

- **Opción A:** por qué se descartó.
- **Opción B:** por qué se descartó.

## Consecuencias

Qué se gana, qué se pierde y qué obliga a hacer a partir de ahora.
```

**Ejemplo completo con una decisión real de este proyecto** (`docs/decisiones/002-validar-cuerpos-con-strictobject.md`):

```markdown
# 002 — Validar los cuerpos con `z.strictObject`

- **Estado:** propuesta
- **Fecha:** 2026-09-21
- **Quién decidió:** equipo

## Contexto

Antes, un cuerpo con una clave mal escrita (por ejemplo `habilidades` en lugar de
`habilidadIds`) se aceptaba: la clave sobrante se ignoraba en silencio y el recurso
se creaba incompleto, sin avisar al cliente.

## Decisión

Los cuerpos de las peticiones se validan con `z.strictObject`, que rechaza con un
400 cualquier campo no declarado. Los parámetros de URL no usan `strict`, porque
los define nuestra ruta y no el cliente. Cada objeto anidado también debe ser
`strictObject`, porque el modo estricto no se propaga hacia adentro.

## Alternativas consideradas

- **`z.object` (ignorar campos sobrantes):** más tolerante con los clientes, pero
  oculta errores de tipeo. Se descartó.

## Consecuencias

El cliente se entera de sus errores de tipeo. Los clientes que envíen campos de más
reciben un 400. El manejador de errores debe informar el nombre del campo desconocido
(que llega en un lugar distinto al de los demás errores de validación).
```

### Anexo F: plantilla de issue de tarea

`.github/ISSUE_TEMPLATE/tarea.md` (propuesta):

```markdown
---
name: Tarea
about: Pedido de trabajo con alcance definido
title: "[TAREA] "
labels: tarea
---

## Objetivo

¿Qué se quiere lograr y para quién?

## Alcance

**Incluye:**
-

**No incluye:**
-

## Criterio de "hecho"

- [ ]
- [ ] `npm run check` pasa

## Nivel estimado

- [ ] Rápido
- [ ] Estándar
- [ ] Estructural

## Dependencias

Tareas que deben estar terminadas antes (por ejemplo: #12). Dejar vacío si no hay.

## Notas

Enlaces, decisiones relacionadas (`docs/decisiones/...`) o dudas abiertas.
```
