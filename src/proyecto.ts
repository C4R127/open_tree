import { MATERIALES_INICIALES } from './catalogo/materiales';
import { esDeCocina, fichaDe } from './catalogo/muebles';
import { PARAMETROS_INICIALES } from './catalogo/parametros';
import type { Configuracion, Mueble, TipoMueble } from './motor/tipos';

export interface Proyecto {
  id: string;
  nombre: string;
  /** Fecha del último cambio, en milisegundos. */
  modificado: number;
  muebles: Mueble[];
  /** Cantidades de herrajes que el usuario cambió, por id de herraje. */
  herrajes: Record<string, number>;
}

/** `crypto.randomUUID` solo existe en páginas seguras; en una red local por http no está. */
export const nuevoId = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

export const crearProyecto = (nombre: string, muebles: Mueble[] = []): Proyecto => ({
  id: nuevoId(),
  nombre,
  modificado: Date.now(),
  muebles,
  herrajes: {},
});

export function crearMueble(tipo: TipoMueble): Mueble {
  const { nombre, medidas, opciones, materiales } = fichaDe(tipo);
  return {
    id: nuevoId(),
    tipo,
    nombre,
    cantidad: 1,
    medidas: { ...medidas },
    origen: 'mueble',
    materiales: { ...materiales },
    opciones: { ...opciones },
  };
}

export const duplicarMueble = (mueble: Mueble): Mueble => ({
  ...structuredClone(mueble),
  id: nuevoId(),
  nombre: `${mueble.nombre} (copia)`,
});

/** Cambia el tipo sin perder lo que el usuario ya escribió. */
export function cambiarTipo(mueble: Mueble, tipo: TipoMueble): Mueble {
  const antes = fichaDe(mueble.tipo);
  const ahora = fichaDe(tipo);
  const { largo, alto, ancho } = mueble.medidas;
  const sinTocar = largo === antes.medidas.largo && alto === antes.medidas.alto && ancho === antes.medidas.ancho;
  return {
    ...mueble,
    tipo,
    nombre: mueble.nombre === antes.nombre ? ahora.nombre : mueble.nombre,
    medidas: sinTocar ? { ...ahora.medidas } : mueble.medidas,
    // Una puerta o una repisa solo significan lo mismo entre los dos muebles de cocina.
    opciones: esDeCocina(mueble.tipo) && esDeCocina(tipo) ? mueble.opciones : { ...ahora.opciones, cantos: mueble.opciones.cantos },
    // La mesa es de madera maciza y los demás, de tablero.
    materiales: (mueble.tipo === 'mesa') === (tipo === 'mesa') ? mueble.materiales : { ...ahora.materiales },
  };
}

/** Un mueble guardado en una versión anterior recibe las opciones que no existían. */
export const completarMueble = (mueble: Mueble): Mueble => ({
  ...mueble,
  opciones: { ...fichaDe(mueble.tipo).opciones, ...mueble.opciones },
});

/** Un proyecto guardado en una versión anterior no tiene cantidades de herrajes. */
export const completarProyecto = (proyecto: Proyecto): Proyecto => ({
  ...proyecto,
  muebles: proyecto.muebles.map(completarMueble),
  herrajes: proyecto.herrajes ?? {},
});

/** Una configuración guardada en una versión anterior recibe los parámetros y materiales nuevos. */
export const completarConfiguracion = ({ parametros, materiales }: Configuracion): Configuracion => ({
  parametros: { ...PARAMETROS_INICIALES, ...parametros },
  materiales: [...materiales, ...MATERIALES_INICIALES.filter((nuevo) => !materiales.some((m) => m.id === nuevo.id))],
});
