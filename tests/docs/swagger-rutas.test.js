import { readdirSync } from 'node:fs';
import { describe, expect, test } from '@jest/globals';
import { swaggerSpec } from '../../src/docs/swagger.js';

// Cada ruta de Express tiene que estar documentada y cada endpoint documentado tiene que existir.
// Los routers se leen sin levantar el servidor; el prefijo con el que los monta routes/index.js se
// repite acá, y el test de tests/http/swagger-allow.test.js detecta si esa tabla se desactualiza.

const MONTAJES = {
  'colectivo.routes.js': '/colectivos',
  'colaboradora.routes.js': '/colaboradoras',
  'mensaje-interno.routes.js': '/colaboradoras/:id/mensajes',
  'habilidad.routes.js': '/habilidades',
  'proyecto.routes.js': '/proyectos',
  'colaboracion.routes.js': '/colaboraciones',
  'health.js': '',
  'auth.routes.js': '/auth',
  'provincia.routes.js': '/provincias',
  'cifras.routes.js': '/cifras',
};

const aFormatoOpenApi = (ruta) => ruta.replace(/:(\w+)/g, '{$1}');

// Una ruta declarada como '/' es la propia colección: no suma barra final al prefijo
const unir = (prefijo, ruta) => (ruta === '/' ? prefijo : prefijo + ruta);

const rutasReales = async () => {
  const endpoints = [];
  for (const [archivo, prefijo] of Object.entries(MONTAJES)) {
    const { default: router } = await import(`../../src/routes/${archivo}`);
    for (const capa of router.stack.filter((c) => c.route)) {
      for (const metodo of Object.keys(capa.route.methods).filter((m) => m !== '_all')) {
        endpoints.push(
          `${metodo.toUpperCase()} ${aFormatoOpenApi(unir(prefijo, capa.route.path))}`
        );
      }
    }
  }
  return endpoints.sort();
};

const rutasDocumentadas = () =>
  Object.entries(swaggerSpec.paths)
    .flatMap(([ruta, operaciones]) =>
      Object.keys(operaciones).map((metodo) => `${metodo.toUpperCase()} ${ruta}`)
    )
    .sort();

describe('rutas de Express y Swagger', () => {
  test('cada ruta de Express está documentada y cada endpoint documentado existe', async () => {
    expect(rutasDocumentadas()).toEqual(await rutasReales());
  });

  test('todos los archivos de rutas figuran en la tabla de montajes', () => {
    const archivos = readdirSync('src/routes').filter((a) => a !== 'index.js');

    expect(archivos.sort()).toEqual(Object.keys(MONTAJES).sort());
  });
});
