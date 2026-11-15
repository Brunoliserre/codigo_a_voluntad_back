import { describe, expect, test } from '@jest/globals';
import { Ubicacion } from '../../src/domain/colectivo/ubicacion.js';

describe('Ubicacion', () => {
  describe('esNacional', () => {
    test('es nacional si no se indica provincia', () => {
      expect(new Ubicacion({}).esNacional()).toBe(true);
    });

    test('no es nacional si se indica una provincia', () => {
      const ubicacion = new Ubicacion({
        provinciaId: '02',
        provinciaNombre: 'Ciudad Autónoma de Buenos Aires',
      });

      expect(ubicacion.esNacional()).toBe(false);
    });
  });

  test('deja en null los datos de localidad y municipio si no se indican', () => {
    const ubicacion = new Ubicacion({ provinciaId: '14', provinciaNombre: 'Córdoba' });

    expect(ubicacion.localidadId).toBeNull();
    expect(ubicacion.localidadNombre).toBeNull();
    expect(ubicacion.municipioId).toBeNull();
    expect(ubicacion.municipioNombre).toBeNull();
  });

  test('conserva los ids tal como vienen, sin convertirlos a número', () => {
    const ubicacion = new Ubicacion({
      provinciaId: '02',
      provinciaNombre: 'Ciudad Autónoma de Buenos Aires',
      localidadId: '0208401002',
      localidadNombre: 'Saavedra',
    });

    expect(ubicacion.provinciaId).toBe('02');
    expect(ubicacion.localidadId).toBe('0208401002');
  });
});
