import { crearPieza, type Contexto } from './piezas';
import { areaUtil } from './plancha';
import { serie } from './posicion';
import type { Aviso, Pieza } from './tipos';

/** Tramo del largo del mueble que ocupa un divisor, desde el borde izquierdo. */
export type Apoyo = [desde: number, hasta: number];

interface DatosFondo {
  /** Medida vertical del fondo. */
  alto: number;
  /** Medida del fondo a lo largo del mueble. */
  largo: number;
  /** Altura del suelo a la que empieza el cuerpo. */
  base: number;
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
  { alto, largo, base, altoInterior, apoyos = [], horizontal = false }: DatosFondo,
): { piezas: Pieza[]; avisos: Aviso[] } {
  const { cuerpo, fondo, parametros } = ctx;
  const util = areaUtil(fondo, parametros).ancho;
  const [conVeta, contraVeta] = horizontal ? [largo, alto] : [alto, largo];
  const entero = contraVeta <= util || (!fondo.conVeta && conVeta <= util);

  if (entero || util <= 0) {
    return {
      piezas: [crearPieza(ctx, { 
        nombre: 'Fondo', grupo: 'fondo', largo: conVeta, ancho: contraVeta, material: fondo,
        orientacion: horizontal ? 'frontalHorizontal' : 'frontalVertical', en: [{ x: RETIRO, y: base + RETIRO, z: 0 }],
      })],
      avisos: [],
    };
  }

  const panos = Math.ceil(largo / util);
  const uniones = Array.from({ length: panos - 1 }, (_, i) => RETIRO + ((i + 1) * largo) / panos);
  const sinApoyo = uniones.filter((x) => !apoyos.some(([desde, hasta]) => x >= desde && x <= hasta));
  const piezas = [
    crearPieza(ctx, { 
      nombre: 'Paño de fondo', grupo: 'fondo', largo: alto, ancho: largo / panos, material: fondo,
      orientacion: 'frontalVertical', en: serie(panos, (i) => ({ x: RETIRO + (i * largo) / panos, y: base + RETIRO, z: 0 })),
    }),
  ];
  if (sinApoyo.length === 0) return { piezas, avisos: [] };

  piezas.push(
    crearPieza(ctx, { 
      nombre: 'Listón de unión del fondo', grupo: 'cuerpo', largo: altoInterior, ancho: 100, material: cuerpo,
      orientacion: 'frontalVertical', en: sinApoyo.map((x) => ({ x: x - 50, y: base + cuerpo.espesor, z: fondo.espesor })),
    }),
  );
  return {
    piezas,
    avisos: [
      {
        nivel: 'advertencia',
        codigo: 'fondo-dividido',
        titulo: `Fondo dividido en ${panos} paños`,
        mensaje: `El fondo no entra entero en la plancha. Se agregó ${sinApoyo.length === 1 ? 'un listón vertical' : `${sinApoyo.length} listones verticales`} donde la unión no cae sobre un divisor. Si cruza una repisa, rebájala en ese punto.`,
      },
    ],
  };
}
