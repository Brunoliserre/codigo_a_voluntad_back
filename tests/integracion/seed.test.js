import { afterAll, beforeAll, describe, expect, jest, test } from '@jest/globals';
import { cerrarMongo, iniciarMongo } from '../helpers/mongo.js';

// El colectivo con localidad necesita el snapshot de Geo: se simula, como en los tests de colectivos
jest.unstable_mockModule('../../src/services/ubicaciones.service.js', () => ({
  resolverUbicacion: jest.fn(),
  completarUbicacion: jest.fn(),
}));

const ubicacionesService = await import('../../src/services/ubicaciones.service.js');
const { Ubicacion } = await import('../../src/domain/colectivo/ubicacion.js');
const { seedInicial } = await import('../../src/seed/index.seed.js');
const colaboracionService = await import('../../src/services/colaboracion.service.js');
const colaboradoraService = await import('../../src/services/colaboradora.service.js');
const proyectoService = await import('../../src/services/proyecto.service.js');
const authService = await import('../../src/services/auth.service.js');
const { PASSWORD_DEMO } = await import('../../src/seed/usuario.seed.js');
const { PostulacionNoPermitidaError } =
  await import('../../src/errors/PostulacionNoPermitidaError.js');

const laFloresta = new Ubicacion({
  provinciaId: '14',
  provinciaNombre: 'Córdoba',
  municipioId: '140077',
  municipioNombre: 'Córdoba',
  localidadId: '1401401002',
  localidadNombre: 'La Floresta',
});

let colaboraciones;
let proyectos;
let colaboradoras;

// Nombre con el que se identifica cada colaboradora en los casos
const quien = (c) => c.colaboradora.nombre ?? c.colaboradora.nickname;

const buscar = (titulo, nombre) =>
  colaboraciones.find((c) => c.proyecto.titulo === titulo && quien(c) === nombre);

beforeAll(async () => {
  await iniciarMongo();
  ubicacionesService.resolverUbicacion.mockReturnValue(laFloresta);
  ubicacionesService.completarUbicacion.mockReturnValue(laFloresta);

  await seedInicial();

  ({ resultados: proyectos } = await proyectoService.listarProyectos({ limite: 50 }));
  // Por proyecto y no con listarColaboraciones: ese listado es público y solo muestra
  // participaciones (ACEPTADA y FINALIZADA), y acá hacen falta las de todos los estados
  colaboraciones = (
    await Promise.all(
      proyectos.map((p) => colaboracionService.listarPorProyecto(p.id, { limite: 50 }))
    )
  ).flatMap((pagina) => pagina.resultados);
  ({ resultados: colaboradoras } = await colaboradoraService.listarColaboradoras({ limite: 50 }));
});

afterAll(cerrarMongo);

describe('seed de colaboraciones', () => {
  test.each([
    ['Sitio web institucional', 'devAnonima', 'ACEPTADA'],
    ['Sitio web institucional', 'Lucía', 'PENDIENTE'],
    ['Sitio web institucional', 'Martín', 'RECHAZADA'],
    ['Sistema de gestión de donaciones', 'devSoloInterna', 'ACEPTADA'],
    ['Sistema de gestión de donaciones', 'Lucía', 'FINALIZADA'],
    ['Sistema de gestión de donaciones', 'Ana', 'PENDIENTE'],
    ['Sistema de gestión de donaciones', 'Martín', 'CANCELADA'],
  ])('%s: %s queda %s', (titulo, nombre, estado) => {
    expect(buscar(titulo, nombre)?.estado).toBe(estado);
  });

  test('crea solo esas siete', () => {
    expect(colaboraciones).toHaveLength(7);
  });

  test('la de devAnonima es anónima', () => {
    expect(buscar('Sitio web institucional', 'devAnonima').anonima).toBe(true);
  });

  test('la baja de Lucía la dio ella, con motivo', () => {
    const finalizada = buscar('Sistema de gestión de donaciones', 'Lucía');

    expect(finalizada.bajaPor).toBe('COLABORADORA');
    expect(finalizada.motivoBaja).toBeTruthy();
  });

  test('el proyecto finalizado queda sin colaboraciones', () => {
    expect(colaboraciones.some((c) => c.proyecto.titulo === 'App de inscripciones')).toBe(false);
  });

  test('el perfil Tester tiene cupo 2 y le queda un lugar', () => {
    const gestion = proyectos.find((p) => p.titulo === 'Sistema de gestión de donaciones');
    const [tester] = gestion.perfiles;
    const aceptadas = colaboraciones.filter(
      (c) => c.perfil.id === tester.id && c.estado === 'ACEPTADA'
    );

    expect(tester.cupo).toBe(2);
    expect(aceptadas).toHaveLength(1);
  });

  test('el perfil Frontend no tiene cupo: la colección de Postman acepta postulaciones ahí', () => {
    const web = proyectos.find((p) => p.titulo === 'Sitio web institucional');

    expect(web.perfiles[0].cupo).toBeNull();
  });

  test('Martín no puede volver a postularse al proyecto que lo rechazó', async () => {
    const web = proyectos.find((p) => p.titulo === 'Sitio web institucional');
    const martin = colaboradoras.find((c) => c.nombre === 'Martín');

    await expect(
      colaboracionService.postular({
        proyectoId: web.id,
        perfilId: web.perfiles[0].id,
        colaboradoraId: martin.id,
      })
    ).rejects.toThrow(PostulacionNoPermitidaError);
  });
});

describe('cuentas de demo', () => {
  test.each(['lucia.gomez@mail.com', 'martin.ruiz@mail.com'])(
    '%s entra con la contraseña de demo',
    async (email) => {
      await expect(authService.login({ email, password: PASSWORD_DEMO })).resolves.toBeDefined();
    }
  );
});
