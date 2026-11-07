// Respuesta de un listado paginado: los resultados de la página pedida más los datos para navegar.
// totalPaginas es 0 cuando no hay resultados.
export const desdePagina = ({ resultados, pagina, limite, total }, mapear) => ({
  resultados: resultados.map(mapear),
  pagina,
  limite,
  total,
  totalPaginas: Math.ceil(total / limite),
});
