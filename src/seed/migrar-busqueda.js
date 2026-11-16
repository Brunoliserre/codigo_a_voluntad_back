import { ProyectoModel } from '../repositories/schemas/proyecto.schema.js';

// La búsqueda (busquedaAbierta y busquedaHasta) pasó del proyecto a cada uno de sus perfiles. Esta
// función copia lo que tenía cada proyecto a todos sus perfiles y borra los campos del proyecto.
// Es idempotente: solo toca los documentos que todavía tienen los campos viejos, así que se puede
// correr más de una vez. Devuelve cuántos proyectos migró.
//
// Usa la colección directa porque el esquema de Mongoose ya no conoce los campos del proyecto.
export const migrarBusquedaAPerfiles = async () => {
  const resultado = await ProyectoModel.collection.updateMany(
    { $or: [{ busquedaAbierta: { $exists: true } }, { busquedaHasta: { $exists: true } }] },
    [
      {
        $set: {
          perfiles: {
            $map: {
              input: '$perfiles',
              as: 'perfil',
              in: {
                $mergeObjects: [
                  '$$perfil',
                  {
                    busquedaAbierta: { $ifNull: ['$busquedaAbierta', true] },
                    busquedaHasta: { $ifNull: ['$busquedaHasta', null] },
                  },
                ],
              },
            },
          },
        },
      },
      { $unset: ['busquedaAbierta', 'busquedaHasta'] },
    ]
  );
  return resultado.modifiedCount;
};
