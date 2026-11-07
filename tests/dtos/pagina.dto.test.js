import { describe, expect, test } from '@jest/globals';
import { desdePagina } from '../../src/dtos/pagina.dto.js';

describe('desdePagina', () => {
  test('mapea los resultados y calcula el total de páginas', () => {
    const pagina = { resultados: [{ id: 1 }, { id: 2 }], pagina: 1, limite: 2, total: 5 };

    expect(desdePagina(pagina, (r) => r.id)).toEqual({
      resultados: [1, 2],
      pagina: 1,
      limite: 2,
      total: 5,
      totalPaginas: 3,
    });
  });

  test('sin resultados hay 0 páginas', () => {
    const pagina = { resultados: [], pagina: 1, limite: 10, total: 0 };

    expect(desdePagina(pagina, (r) => r).totalPaginas).toBe(0);
  });
});
