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
- Jest para testing
- Swagger (OpenAPI 3.0) para documentación
- Docker y Docker Compose

## Cómo levantarlo

### Con Docker (recomendado)

```bash
docker compose up --build
```

### Local

```bash
npm install
npm run dev
```

En ambos casos la API queda en `http://localhost:3000`.

Está disponible el endpoint `/healthcheck` que verifica que el servicio esté operativo

## Documentación de la API

La especificación OpenAPI está en [`docs/openapi.yaml`](docs/openapi.yaml).

Con el proyecto corriendo, la documentación interactiva está en
`http://localhost:3000/api-docs`.

En [`postman/`](postman/) está la colección de Postman con los casos de uso
principales, incluyendo los casos de error.

## Tests

```bash
npm test
```

Cubren la capa de servicios y la de dominio. 
Los casos centrales son las dos reglas de negocio del enunciado: que una persona no pueda anotarse a un proyecto sin contar con alguna de las habilidades requeridas, y que no se puedan generar colaboraciones en un proyecto finalizado.

## Arquitectura

src/
├── routes/ mapean URL + verbo a un controller
├── controllers/ capa de presentación: traducen HTTP ↔ dominio
├── services/ lógica de negocio y orquestación de casos de uso
├── repositories/ persistencia (en memoria en esta entrega)
├── domain/ entidades del dominio y sus enums
├── dtos/ representación de salida hacia el cliente
├── errors/ errores tipificados
├── middlewares/ manejo de errores y rutas inexistentes
└── seed/ datos iniciales de prueba

### Modelo de dominio

Las reglas de negocio viven en la capa de servicios, pero las entidades
conservan métodos que consultan o modifican su propio estado —
`estaFinalizado()`, `finalizar()`, `nombreVisible`. Es un híbrido consciente
entre el modelo anémico y el enriquecido: mover esas consultas al service
habría implicado repetir la comparación contra la representación interna del
estado en cada lugar que la necesite.

#### Diagrama de clases

```mermaid
classDiagram
    class Colectivo {
        +number id
        +string nombre
        +string descripcion
        +string ubicacion
        +TipoColectivo tipoColectivo
        +Proyecto[] proyectos
        +asignarId(id)
        +cargarProyecto(proyecto)
    }

    class Proyecto {
        +number id
        +string titulo
        +string descripcion
        +Compromiso compromiso
        +Modalidad[] modalidades
        +Estado estado
        +Habilidad[] habilidades
        +number colectivoId
        +Colaboracion[] colaboraciones
        +asignarId(id)
        +cargarColaboracion(colaboracion)
        +finalizar()
        +estaFinalizado() boolean
    }

    class Colaboradora {
        +number id
        +string nombre
        +string apellido
        +string nickname
        +string cuentaGithub
        +string cuentaGitlab
        +string presentacion
        +string datoContacto
        +Pronombre[] pronombres
        +Habilidad[] habilidades
        +Colaboracion[] colaboraciones
        +nombreVisible() string
        +asignarId(id)
        +cargarColaboracion(colaboracion)
    }

    class Colaboracion {
        +number id
        +Proyecto proyecto
        +Colaboradora colaboradora
        +Date fechaInicio
        +asignarId(id)
    }

    class Habilidad {
        +number id
        +string titulo
        +string codigo
        +string descripcion
        +asignarId(id)
    }

    class Compromiso {
        +string unidad
        +number cantidad
    }

    class Pronombre {
        +string pronombre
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

    Colectivo "1" o-- "*" Proyecto : cargarProyecto()
    Proyecto "1" *-- "1" Compromiso
    Proyecto "*" o-- "*" Habilidad : requiere
    Colaboradora "*" o-- "*" Habilidad : posee
    Colaboradora "1" *-- "*" Pronombre
    Colaboracion "*" --> "1" Proyecto
    Colaboracion "*" --> "1" Colaboradora
    Proyecto "1" o-- "*" Colaboracion : cargarColaboracion()
    Colaboradora "1" o-- "*" Colaboracion : cargarColaboracion()

    Proyecto ..> Estado
    Proyecto ..> Modalidad
    Colectivo ..> TipoColectivo
    Compromiso ..> UnidadCompromiso
    Pronombre ..> TipoPronombre
```

### Persistencia

Cada repositorio mantiene un array en memoria y un contador de ids. Al
reiniciar la aplicación o el contenedor se pierde todo lo creado durante la
sesión; solo persisten los datos de la seed, que se cargan en cada arranque.

