// Piezas comunes de los listados paginados. Viven en la capa de repositorios porque skip, limit y
// sort son detalles de Mongo: de acá para arriba solo se habla de página, límite y orden.

// 'recientes' (por defecto) es el último dado de alta primero. El _id de Mongo crece con el alta y
// desempata, así que las páginas no se mezclan aunque dos documentos compartan el campo de orden.
export const sentidoDe = (orden) => (orden === 'antiguos' ? 1 : -1);

// Sin limite devuelve todo: lo usan las consultas internas que no son un listado para el cliente
export const paginar = (consulta, { pagina = 1, limite } = {}) =>
  limite ? consulta.skip((pagina - 1) * limite).limit(limite) : consulta;
