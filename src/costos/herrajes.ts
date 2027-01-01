import { sumarHerrajes } from '../motor/herrajes';
import type { Herraje, Mueble, Resultado } from '../motor/tipos';
import type { Proyecto } from '../proyecto';

export interface MuebleCalculado {
  mueble: Mueble;
  resultado: Resultado;
}

export interface HerrajeDelProyecto extends Herraje {
  /** La que calculó el motor; `cantidad` es la que se compra. */
  sugerida: number;
}

/** Herrajes de todos los muebles, con las cantidades que el usuario cambió. */
export const herrajesDelProyecto = (proyecto: Proyecto, muebles: MuebleCalculado[]): HerrajeDelProyecto[] =>
  sumarHerrajes(muebles.map((m) => m.resultado.herrajes)).map((h) => ({
    ...h,
    sugerida: h.cantidad,
    cantidad: proyecto.herrajes[h.id] ?? h.cantidad,
  }));
