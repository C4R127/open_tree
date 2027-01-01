import type { Caja, Eje } from '../motor/posicion';
import type { Medidas } from '../motor/tipos';

export type VistaPlana = 'frontal' | 'lateral' | 'superior';

/** Ejes de cada vista: `h` y `v` en el papel, y `fondo` hacia quien mira (+1) o al revés (−1). */
const VISTAS: Record<VistaPlana, { h: Eje; v: Eje; vHaciaArriba: boolean; fondo: Eje; sentido: 1 | -1 }> = {
  frontal: { h: 'x', v: 'y', vHaciaArriba: true, fondo: 'z', sentido: 1 },
  // Desde la izquierda: el fondo queda a la izquierda y las puertas a la derecha.
  lateral: { h: 'z', v: 'y', vHaciaArriba: true, fondo: 'x', sentido: -1 },
  // Desde arriba, con el frente abajo.
  superior: { h: 'x', v: 'z', vHaciaArriba: false, fondo: 'y', sentido: 1 },
};

const EJE_DE_MEDIDA: Record<Eje, keyof Medidas> = { x: 'largo', y: 'alto', z: 'ancho' };

export interface Rect {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

/** Tamaño del mueble en una vista. */
export function tamanoDeVista(vista: VistaPlana, medidas: Medidas): { ancho: number; alto: number } {
  const { h, v } = VISTAS[vista];
  return { ancho: medidas[EJE_DE_MEDIDA[h]], alto: medidas[EJE_DE_MEDIDA[v]] };
}

/** Proyecta las cajas y las ordena de la más lejana a la más cercana, para dibujarlas en ese orden. */
export function proyectar<T extends Caja>(cajas: T[], vista: VistaPlana, medidas: Medidas): { caja: T; rect: Rect }[] {
  const { h, v, vHaciaArriba, fondo, sentido } = VISTAS[vista];
  const total = tamanoDeVista(vista, medidas).alto;
  const cercania = ({ min, tamano }: Caja) => (sentido === 1 ? min[fondo] + tamano[fondo] : -min[fondo]);
  return cajas
    .toSorted((a, b) => cercania(a) - cercania(b))
    .map((caja) => ({
      caja,
      rect: {
        x: caja.min[h],
        y: vHaciaArriba ? total - caja.min[v] - caja.tamano[v] : caja.min[v],
        ancho: caja.tamano[h],
        alto: caja.tamano[v],
      },
    }));
}
