import type { Contexto } from './piezas';
import type { Opciones, Resultado } from './tipos';

/** Lo que devuelve la fórmula de cada mueble, antes de las validaciones comunes. */
export type Despiece = Pick<Resultado, 'piezas' | 'avisos' | 'datos'>;

export interface FormulaMueble {
  /** Cantidades que usa este mueble: nombre para el usuario, valor y mínimo. */
  cantidades: (opciones: Opciones) => [nombre: string, valor: number, minimo: number][];
  calcular: (ctx: Contexto) => Despiece;
}
