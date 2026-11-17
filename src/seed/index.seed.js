import { HabilidadModel } from '../repositories/schemas/habilidad.schema.js';
import { ColaboradoraModel } from '../repositories/schemas/colaboradora.schema.js';
import { ColectivoModel } from '../repositories/schemas/colectivo.schema.js';
import { ProyectoModel } from '../repositories/schemas/proyecto.schema.js';
import { ColaboracionModel } from '../repositories/schemas/colaboracion.schema.js';
import { MensajeInternoModel } from '../repositories/schemas/mensaje-interno.schema.js';
import { UsuarioModel } from '../repositories/schemas/usuario.schema.js';
import { seedHabilidades } from './habilidad.seed.js';
import { seedColaboradoras } from './colaboradora.seed.js';
import { seedColectivos } from './colectivo.seed.js';
import { cerrarBusquedaDeAnalistas, seedProyectos } from './proyecto.seed.js';
import { seedMensajes } from './mensaje-interno.seed.js';
import { seedUsuarios } from './usuario.seed.js';
import { seedColaboraciones } from './colaboracion.seed.js';

export const limpiar = async () => {
  await Promise.all([
    HabilidadModel.deleteMany({}),
    ColaboradoraModel.deleteMany({}),
    ColectivoModel.deleteMany({}),
    ProyectoModel.deleteMany({}),
    ColaboracionModel.deleteMany({}),
    MensajeInternoModel.deleteMany({}),
    UsuarioModel.deleteMany({}),
  ]);
};

export const seedInicial = async () => {
  const habilidades = await seedHabilidades();
  const colectivos = await seedColectivos();
  const proyectos = await seedProyectos(habilidades, colectivos);
  const colaboradoras = await seedColaboradoras(habilidades);
  const usuarios = await seedUsuarios(colectivos, colaboradoras);
  await seedMensajes(proyectos, colaboradoras, usuarios);
  await seedColaboraciones(proyectos, colaboradoras);
  await cerrarBusquedaDeAnalistas(proyectos);
};
