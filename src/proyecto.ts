import { fichaDe, OPCIONES_INICIALES } from './catalogo/muebles';
import type { Mueble, TipoMueble } from './motor/tipos';

export interface Proyecto {
  id: string;
  nombre: string;
  /** Fecha del último cambio, en milisegundos. */
  modificado: number;
  muebles: Mueble[];
}

/** `crypto.randomUUID` solo existe en páginas seguras; en una red local por http no está. */
export const nuevoId = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

export const crearProyecto = (nombre: string, muebles: Mueble[] = []): Proyecto => ({
  id: nuevoId(),
  nombre,
  modificado: Date.now(),
  muebles,
});

export function crearMueble(tipo: TipoMueble): Mueble {
  const { nombre, medidas } = fichaDe(tipo);
  return {
    id: nuevoId(),
    tipo,
    nombre,
    cantidad: 1,
    medidas: { ...medidas },
    origen: 'mueble',
    materiales: { cuerpo: 'mdp-blanco-18', frente: 'mdp-blanco-18', fondo: 'mdf-blanco-3' },
    opciones: { ...OPCIONES_INICIALES },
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
  };
}
