import { randomUUID } from 'node:crypto';

export class Perfil {
  constructor({
    id = randomUUID(),
    descripcion,
    compromiso,
    modalidades = [],
    habilidadesRequeridas = [],
    habilidadesOpcionales = [],
    cupo = null,
    busquedaAbierta = true,
    busquedaHasta = null,
  }) {
    this.id = id;
    this.descripcion = descripcion;
    this.compromiso = compromiso;
    this.modalidades = modalidades;
    this.habilidadesRequeridas = habilidadesRequeridas;
    this.habilidadesOpcionales = habilidadesOpcionales;
    this.cupo = cupo;
    this.busquedaAbierta = busquedaAbierta;
    this.busquedaHasta = busquedaHasta;
  }

  // cupo es el límite de colaboraciones del perfil; null significa sin límite.
  // Cuentan solo las colaboraciones aceptadas, que le pasa quien las conoce.
  tieneCupoDisponible(aceptadas) {
    return this.cupo === null || aceptadas < this.cupo;
  }

  esCubiertoPor(colaboradora) {
    const codigos = colaboradora.habilidades.map((hab) => hab.codigo);
    return this.habilidadesRequeridas.some((req) => codigos.includes(req.codigo));
  }

  cambiarDescripcion(descripcion) {
    this.descripcion = descripcion;
  }

  cambiarCompromiso(compromiso) {
    this.compromiso = compromiso;
  }

  cambiarModalidades(modalidades) {
    this.modalidades = modalidades;
  }

  cambiarHabilidadesRequeridas(habilidades) {
    this.habilidadesRequeridas = habilidades;
  }

  cambiarHabilidadesOpcionales(habilidades) {
    this.habilidadesOpcionales = habilidades;
  }

  cambiarCupo(cupo) {
    this.cupo = cupo;
  }

  // La búsqueda es de cada perfil: un proyecto puede buscar Backend y tener Diseño cerrado.
  // busquedaHasta es la fecha límite; null significa sin fecha.
  abrirBusqueda(hasta = null) {
    this.busquedaAbierta = true;
    this.busquedaHasta = hasta;
  }

  cerrarBusqueda() {
    this.busquedaAbierta = false;
  }

  // Lo que no viene (undefined) queda como está; null en hasta es sin fecha.
  // Cambiar solo la fecha no abre una búsqueda cerrada
  cambiarBusqueda({ abierta = this.busquedaAbierta, hasta = this.busquedaHasta } = {}) {
    if (abierta) {
      this.abrirBusqueda(hasta);
    } else {
      this.cerrarBusqueda();
      this.busquedaHasta = hasta;
    }
  }

  // Abierta pero con la fecha de cierre ya pasada: no recibe postulaciones aunque diga abierta
  busquedaVencida(hoy = new Date()) {
    return this.busquedaAbierta && this.busquedaHasta !== null && hoy > this.busquedaHasta;
  }

  // Abierta y en fecha. Que el proyecto esté activo lo decide el proyecto
  aceptaPostulaciones(hoy = new Date()) {
    if (!this.busquedaAbierta) return false;
    return this.busquedaHasta === null || hoy <= this.busquedaHasta;
  }
}
