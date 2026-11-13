// Busca texto en uno o varios campos sin distinguir mayúsculas ni acentos: "cordoba" encuentra
// "Córdoba" y al revés. El texto se escapa antes de armar la regex: "c++" busca literalmente c++,
// y nadie puede mandar una regex propia (ni una que haga trabajar de más a la base)
const ESPECIALES = /[.*+?^${}()|[\]\\]/g;

const VARIANTES = {
  a: 'aáàäâ',
  e: 'eéèëê',
  i: 'iíìïî',
  o: 'oóòöô',
  u: 'uúùüû',
  n: 'nñ',
};

// De cada letra con tilde a su letra base: así "Córdoba" y "cordoba" arman el mismo patrón
const BASE = Object.fromEntries(
  Object.entries(VARIANTES).flatMap(([base, letras]) => [...letras].map((letra) => [letra, base]))
);

export const patronDe = (texto) =>
  [...texto.toLowerCase()]
    .map((letra) => {
      const base = BASE[letra] ?? letra;
      return VARIANTES[base] ? `[${VARIANTES[base]}]` : letra.replace(ESPECIALES, '\\$&');
    })
    .join('');

// Condición de Mongo: alguno de los campos contiene el texto
export const contieneTexto = (campos, texto) => {
  const regex = { $regex: patronDe(texto), $options: 'i' };
  return { $or: campos.map((campo) => ({ [campo]: regex })) };
};
