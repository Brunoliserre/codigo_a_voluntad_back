import { describe, expect, test } from '@jest/globals';
import { swaggerSpec } from '../../src/docs/swagger.js';
import {
  actualizarColectivoSchema,
  crearColectivoSchema,
} from '../../src/schemas/colectivo.schema.js';
import {
  actualizarHabilidadSchema,
  crearHabilidadSchema,
} from '../../src/schemas/habilidad.schema.js';
import {
  crearColaboradoraSchema,
  actualizarColaboradoraSchema,
} from '../../src/schemas/colaboradora.schema.js';
import {
  postularseSchema,
  resolverPostulacionSchema,
  resolverPostulacionPropiaSchema,
} from '../../src/schemas/colaboracion.schema.js';
import {
  crearProyectoSchema,
  actualizarProyectoSchema,
} from '../../src/schemas/proyecto.schema.js';
import { crearPerfilSchema, actualizarPerfilSchema } from '../../src/schemas/perfil.schema.js';
import { crearLogroSchema, actualizarLogroSchema } from '../../src/schemas/logro.schema.js';
import {
  enviarMensajeSchema,
  actualizarLeidoSchema,
} from '../../src/schemas/mensaje-interno.schema.js';
import { registroSchema, loginSchema } from '../../src/schemas/auth.schema.js';

// Los ejemplos de body del Swagger se prueban contra el schema Zod que valida la API de verdad:
// si el documento y el código se desfasan (como pasó con ubicacion -> localidadId), falla acá.
// Los ejemplos cuyo nombre empieza con "invalido" están para mostrar un 400 y tienen que fallar.

const VALIDADORES = [
  ['/colectivos', 'post', crearColectivoSchema],
  ['/colectivos/{id}', 'patch', actualizarColectivoSchema],
  ['/habilidades', 'post', crearHabilidadSchema],
  ['/habilidades/{id}', 'patch', actualizarHabilidadSchema],
  ['/colaboradoras', 'post', crearColaboradoraSchema],
  ['/colaboradoras/{id}', 'patch', actualizarColaboradoraSchema],
  ['/proyectos', 'post', crearProyectoSchema],
  ['/proyectos/{id}', 'patch', actualizarProyectoSchema],
  ['/proyectos/{id}/perfiles', 'post', crearPerfilSchema],
  ['/proyectos/{id}/perfiles/{perfilId}', 'patch', actualizarPerfilSchema],
  ['/proyectos/{id}/logros', 'post', crearLogroSchema],
  ['/proyectos/{id}/logros/{logroId}', 'patch', actualizarLogroSchema],
  ['/colaboradoras/{id}/mensajes', 'post', enviarMensajeSchema],
  ['/colaboradoras/{id}/mensajes/{mensajeId}', 'patch', actualizarLeidoSchema],
  ['/proyectos/{id}/postulaciones', 'post', postularseSchema],
  ['/proyectos/{id}/postulaciones/{postulacionId}', 'patch', resolverPostulacionSchema],
  ['/colaboradoras/{id}/postulaciones/{postulacionId}', 'patch', resolverPostulacionPropiaSchema],
  ['/auth/registro', 'post', registroSchema],
  ['/auth/login', 'post', loginSchema],
];

const ejemplosDe = (ruta, metodo) =>
  Object.entries(
    swaggerSpec.paths[ruta][metodo].requestBody.content['application/json'].examples ?? {}
  );

describe('ejemplos de body del Swagger', () => {
  test.each(VALIDADORES)(
    '%s %s: los ejemplos válidos pasan el schema real',
    (ruta, metodo, schema) => {
      const validos = ejemplosDe(ruta, metodo).filter(([nombre]) => !nombre.startsWith('invalido'));

      expect(validos.length).toBeGreaterThan(0);
      validos.forEach(([nombre, { value }]) => {
        const resultado = schema.safeParse(value);
        expect({ nombre, errores: resultado.error?.issues }).toEqual({
          nombre,
          errores: undefined,
        });
      });
    }
  );

  test.each(VALIDADORES)(
    '%s %s: los ejemplos "invalido" fallan el schema real',
    (ruta, metodo, schema) => {
      ejemplosDe(ruta, metodo)
        .filter(([nombre]) => nombre.startsWith('invalido'))
        .forEach(([, { value }]) => expect(schema.safeParse(value).success).toBe(false));
    }
  );

  test('todo body documentado tiene su validador en la tabla', () => {
    const conBody = Object.entries(swaggerSpec.paths).flatMap(([ruta, operaciones]) =>
      Object.entries(operaciones)
        .filter(([, operacion]) => operacion.requestBody)
        .map(([metodo]) => `${ruta} ${metodo}`)
    );
    const registrados = VALIDADORES.map(([ruta, metodo]) => `${ruta} ${metodo}`);

    expect(conBody.sort()).toEqual(registrados.sort());
  });
});
