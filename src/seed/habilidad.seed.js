import * as habilidadService from '../services/habilidad.service.js';

export const seedHabilidades = async () => {
  const react = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Web React',
    descripcion: 'Frontend con React',
  });

  const node = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Backend Node',
    descripcion: 'Backend con Node',
  });

  const python = await habilidadService.crearHabilidad({
    titulo: 'Desarrollo Python',
    descripcion: 'Scripting y automatización',
  });

  return { react, node, python };
};
