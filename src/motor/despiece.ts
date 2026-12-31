import type { Resultado } from './tipos';

/** Lo que devuelve la fórmula de cada mueble, antes de las validaciones comunes. */
export type Despiece = Pick<Resultado, 'piezas' | 'avisos' | 'datos'>;
