import { crearPieza, type Contexto } from './piezas';
import { areaUtil } from './plancha';
import type { Aviso, Pieza } from './tipos';

/** Tramo del largo del mueble que ocupa un divisor, desde el borde izquierdo. */
export type Apoyo = [desde: number, hasta: number];

interface DatosFondo {
  /** Medida vertical del fondo. */
  alto: number;
  /** Medida del fondo a lo largo del mueble. */
  largo: number;
  /** Alto interior del mueble: es el largo del listón de unión. */
  altoInterior: number;
  /** Divisores donde puede caer una unión. */
  apoyos?: Apoyo[];
  /** En la cómoda la veta del fondo corre a lo largo del mueble. */
  horizontal?: boolean;
}

/** El fondo queda 1 mm adentro del mueble por cada lado. */
const RETIRO = 1;

/** Divisores de `espesor` que separan espacios iguales de `libre`. */
export const apoyosDeDivisores = (cantidad: number, libre: number, espesor: number): Apoyo[] =>
  Array.from({ length: cantidad }, (_, i) => {
    const desde = espesor + (i + 1) * libre + i * espesor;
    return [desde, desde + espesor];
  });

/** Fondo entero o, si no entra en la plancha, dividido en paños iguales con listón en las uniones sin apoyo. */
export function calcularFondo(
  ctx: Contexto,
  { alto, largo, altoInterior, apoyos = [], horizontal = false }: DatosFondo,
): { piezas: Pieza[]; avisos: Aviso[] } {
  const { cuerpo, fondo, parametros } = ctx;
  const util = areaUtil(fondo, parametros).ancho;
  const [conVeta, contraVeta] = horizontal ? [largo, alto] : [alto, largo];
  const entero = contraVeta <= util || (!fondo.conVeta && conVeta <= util);

  if (entero || util <= 0) {
    return {
      piezas: [crearPieza(ctx, { nombre: 'Fondo', grupo: 'fondo', cantidad: 1, largo: conVeta, ancho: contraVeta, material: fondo })],
      avisos: [],
    };
  }

  const panos = Math.ceil(largo / util);
  const uniones = Array.from({ length: panos - 1 }, (_, i) => RETIRO + ((i + 1) * largo) / panos);
  const sinApoyo = uniones.filter((x) => !apoyos.some(([desde, hasta]) => x >= desde && x <= hasta)).length;
  const piezas = [
    crearPieza(ctx, { nombre: 'Paño de fondo', grupo: 'fondo', cantidad: panos, largo: alto, ancho: largo / panos, material: fondo }),
  ];
  if (sinApoyo === 0) return { piezas, avisos: [] };

  piezas.push(
    crearPieza(ctx, { nombre: 'Listón de unión del fondo', grupo: 'cuerpo', cantidad: sinApoyo, largo: altoInterior, ancho: 100, material: cuerpo }),
  );
  return {
    piezas,
    avisos: [
      {
        nivel: 'advertencia',
        codigo: 'fondo-dividido',
        titulo: `Fondo dividido en ${panos} paños`,
        mensaje: `El fondo no entra entero en la plancha. Se agregó ${sinApoyo === 1 ? 'un listón vertical' : `${sinApoyo} listones verticales`} donde la unión no cae sobre un divisor.`,
      },
    ],
  };
}
