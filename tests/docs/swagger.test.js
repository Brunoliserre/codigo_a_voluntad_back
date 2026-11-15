import { describe, expect, test } from '@jest/globals';
import { swaggerSpec } from '../../src/docs/swagger.js';
import { Codigo } from '../../src/errors/codigos.js';

// swagger-jsdoc descarta en silencio un bloque @openapi con YAML inválido: el endpoint desaparece
// del documento sin que falle nada. Estos tests detectan ese caso y los $ref rotos.

const referenciasDe = (valor, encontradas = new Set()) => {
  if (Array.isArray(valor)) valor.forEach((v) => referenciasDe(v, encontradas));
  else if (valor && typeof valor === 'object') {
    Object.entries(valor).forEach(([clave, v]) => {
      if (clave === '$ref') encontradas.add(v);
      else referenciasDe(v, encontradas);
    });
  }
  return encontradas;
};

describe('documentación Swagger generada', () => {
  test.each([
    ['/colaboradoras/{id}/mensajes', ['get', 'post']],
    ['/colaboradoras/{id}/mensajes/{mensajeId}', ['patch']],
    ['/colaboradoras', ['get', 'post']],
    ['/colaboradoras/{id}', ['get', 'patch']],
  ])('documenta %s con los métodos %j', (ruta, metodos) => {
    metodos.forEach((metodo) => {
      expect(swaggerSpec.paths[ruta]?.[metodo]).toBeDefined();
    });
  });

  test('todos los $ref apuntan a un componente que existe', () => {
    // Los $ref pueden ir a schemas, parameters, responses o headers: se resuelve el camino completo
    const rotos = [...referenciasDe(swaggerSpec)].filter((ref) => {
      const destino = ref
        .replace('#/', '')
        .split('/')
        .reduce((nodo, clave) => nodo?.[clave], swaggerSpec);
      return !destino;
    });

    expect(rotos).toEqual([]);
  });

  test('documenta la respuesta de un mensaje con el resultado del envío externo', () => {
    const { properties } = swaggerSpec.components.schemas.mensajes_respuesta;

    expect(properties.envioExterno.properties.estado.enum).toEqual([
      'NO_APLICA',
      'ENVIADA',
      'FALLIDA',
    ]);
  });

  test('el body de colaboradoras documenta los campos actuales y no el viejo datoContacto', () => {
    const { properties } = swaggerSpec.components.schemas.colaboradoras_body;

    expect(properties).toHaveProperty('mediosDeContacto');
    expect(properties).toHaveProperty('aceptaNotificacionesExternas');
    expect(properties).toHaveProperty('medioPreferido');
    expect(properties).not.toHaveProperty('datoContacto');
  });
});

describe('códigos de error en la documentación', () => {
  test('error_respuesta lista exactamente los códigos del catálogo', () => {
    const { codigo } = swaggerSpec.components.schemas.error_respuesta.properties;

    expect([...codigo.enum].sort()).toEqual(Object.values(Codigo).sort());
  });
});
