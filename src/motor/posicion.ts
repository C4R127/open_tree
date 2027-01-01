import type { Orientacion, Pieza, Punto } from './tipos';

export type Eje = keyof Punto;

/** Qué eje del mueble sigue cada lado de la pieza. */
const EJES: Record<Orientacion, { largo: Eje; ancho: Eje; espesor: Eje }> = {
  lateral: { largo: 'y', ancho: 'z', espesor: 'x' },
  horizontal: { largo: 'x', ancho: 'z', espesor: 'y' },
  frontalVertical: { largo: 'y', ancho: 'x', espesor: 'z' },
  frontalHorizontal: { largo: 'x', ancho: 'y', espesor: 'z' },
  costado: { largo: 'z', ancho: 'y', espesor: 'x' },
};

export interface Caja {
  /** Esquina izquierda, inferior y trasera. */
  min: Punto;
  tamano: Punto;
}

/** Volumen que ocupa cada unidad de una pieza en un mueble. Usa sus medidas finales. */
export function cajasDePieza({ posicion, orientacion, final }: Pieza): Caja[] {
  const ejes = EJES[orientacion];
  const tamano = { x: 0, y: 0, z: 0 };
  tamano[ejes.largo] = final.largo;
  tamano[ejes.ancho] = final.ancho;
  tamano[ejes.espesor] = final.espesor;
  return posicion.map((min) => ({ min, tamano }));
}

/** Arranque de `cantidad` tableros repartidos a igual distancia entre `desde` y `hasta`. */
export function repartir(cantidad: number, desde: number, hasta: number, espesor: number): number[] {
  const luz = (hasta - desde - cantidad * espesor) / (cantidad + 1);
  return Array.from({ length: cantidad }, (_, i) => desde + luz + i * (luz + espesor));
}

/** Un valor por cada unidad, de 0 a `cantidad - 1`. */
export const serie = <T>(cantidad: number, crear: (i: number) => T): T[] => Array.from({ length: cantidad }, (_, i) => crear(i));
