import { crearPieza, type Contexto } from './piezas';
import { areaUtil } from './plancha';
import type { Aviso, Pieza } from './tipos';

interface DatosFondo {
  /** Medida vertical del fondo. */
  alto: number;
  /** Medida del fondo a lo largo del mueble. */
  largo: number;
  /** Alto interior del mueble: es el largo del listón de unión. */
  altoInterior: number;
}

/**
 * Fondo entero o, si no entra en la plancha, dividido en paños iguales.
 * Los muebles de cocina no tienen divisores, así que cada unión lleva un listón.
 */
export function calcularFondo(ctx: Contexto, { alto, largo, altoInterior }: DatosFondo): { piezas: Pieza[]; avisos: Aviso[] } {
  const { cuerpo, fondo, parametros } = ctx;
  const util = areaUtil(fondo, parametros).ancho;
  const entero = largo <= util || (!fondo.conVeta && alto <= util);

  if (entero || util <= 0) {
    return {
      piezas: [crearPieza(ctx, { nombre: 'Fondo', grupo: 'fondo', cantidad: 1, largo: alto, ancho: largo, material: fondo })],
      avisos: [],
    };
  }

  const panos = Math.ceil(largo / util);
  const uniones = panos - 1;
  return {
    piezas: [
      crearPieza(ctx, { nombre: 'Paño de fondo', grupo: 'fondo', cantidad: panos, largo: alto, ancho: largo / panos, material: fondo }),
      crearPieza(ctx, { nombre: 'Listón de unión del fondo', grupo: 'cuerpo', cantidad: uniones, largo: altoInterior, ancho: 100, material: cuerpo }),
    ],
    avisos: [
      {
        nivel: 'advertencia',
        codigo: 'fondo-dividido',
        titulo: `Fondo dividido en ${panos} paños`,
        mensaje: `El fondo no entra entero en la plancha. Se agregó ${uniones === 1 ? 'un listón vertical' : `${uniones} listones verticales`} para unir los paños.`,
      },
    ],
  };
}
