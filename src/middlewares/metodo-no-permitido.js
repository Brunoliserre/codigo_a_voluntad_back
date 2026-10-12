import { MetodoNoPermitidoError } from '../errors/MetodoNoPermitidoError.js';

// Los métodos que declaró la ruta, más HEAD (lo resuelve el GET) y OPTIONS (lo contesta este middleware)
const permitidosDe = (ruta) => {
  const metodos = new Set(['OPTIONS']);
  for (const metodo of Object.keys(ruta.methods)) {
    if (metodo === '_all') continue;
    metodos.add(metodo.toUpperCase());
    if (metodo === 'get') metodos.add('HEAD');
  }
  return [...metodos].sort().join(', ');
};

// Va con .all() al final de cada ruta: como Express prueba los handlers en orden, solo llega acá
// un método que la ruta no declaró
export const metodoNoPermitido = (req, res, next) => {
  const permitidos = permitidosDe(req.route);
  if (req.method === 'OPTIONS') {
    return res.set('Allow', permitidos).sendStatus(204);
  }
  next(new MetodoNoPermitidoError(req.method, permitidos));
};
