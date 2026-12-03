// Generador pseudoaleatorio con semilla (mulberry32): con la misma semilla da siempre la misma
// secuencia, así el seed grande carga los mismos datos en cada corrida y se pueden repetir capturas.
// No sirve para nada criptográfico: solo para repartir datos de prueba
export const crearAzar = (semilla) => {
  let estado = semilla >>> 0;

  const siguiente = () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Entero entre min y max, los dos incluidos
  const entero = (min, max) => min + Math.floor(siguiente() * (max - min + 1));

  const elegir = (lista) => lista[Math.floor(siguiente() * lista.length)];

  const probabilidad = (p) => siguiente() < p;

  // Copia mezclada (Fisher-Yates): no toca la lista original
  const mezclar = (lista) => {
    const copia = [...lista];
    for (let i = copia.length - 1; i > 0; i -= 1) {
      const j = Math.floor(siguiente() * (i + 1));
      [copia[i], copia[j]] = [copia[j], copia[i]];
    }
    return copia;
  };

  // Varios elementos distintos de la lista
  const algunos = (lista, cantidad) => mezclar(lista).slice(0, cantidad);

  // Elige una clave según su peso: { ACTIVO: 70, PAUSADO: 10 } sale ACTIVO 7 de cada 8 veces
  const ponderado = (pesos) => {
    const entradas = Object.entries(pesos);
    const total = entradas.reduce((suma, [, peso]) => suma + peso, 0);
    let tirada = siguiente() * total;
    for (const [clave, peso] of entradas) {
      tirada -= peso;
      if (tirada < 0) return clave;
    }
    return entradas.at(-1)[0];
  };

  return { siguiente, entero, elegir, probabilidad, mezclar, algunos, ponderado };
};
