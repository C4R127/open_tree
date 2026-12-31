import type { Contexto } from './piezas';
import type { Opciones, Resultado } from './tipos';

/** Lo que devuelve la fórmula de cada mueble, antes de las validaciones comunes. */
export interface Despiece extends Pick<Resultado, 'piezas' | 'avisos' | 'datos'> {
  /** Encuentros atornillados entre un lateral o divisor y otra pieza, por mueble. */
  uniones: number;
}

export interface FormulaMueble {
  /** Cantidades que usa este mueble: nombre para el usuario, valor y mínimo. */
  cantidades: (opciones: Opciones) => [nombre: string, valor: number, minimo: number][];
  calcular: (ctx: Contexto) => Despiece;
}
