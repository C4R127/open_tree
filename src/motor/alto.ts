import type { Despiece, FormulaMueble } from './despiece';
import { calcularFondo } from './fondo';
import { redondearAbajo } from './numeros';
import { crearPieza, DELGADO_1_LARGO, DELGADO_LARGO_Y_ANCHO, GRUESO_4_LADOS, type Contexto } from './piezas';
import { repartir, serie } from './posicion';
import { avisoFijarPared } from './validar';

/** Mueble alto de cocina: cuelga de la pared, sin zócalo ni encimera. */
function calcular(ctx: Contexto): Despiece {
  const { cuerpo, frente, fondo, parametros } = ctx;
  const { largo: L, alto: H, ancho: A } = ctx.medidas;
  const { g, t } = parametros;
  const { puertas: n, repisas: r } = ctx.mueble.opciones;
  const e = cuerpo.espesor;

  const Li = L - 2 * e;
  const Pc = A - fondo.espesor - (n > 0 ? frente.espesor + t : 0);

  const delCuerpo = { grupo: 'cuerpo', material: cuerpo } as const;
  const respaldo = calcularFondo(ctx, { alto: H - 2, largo: L - 2, base: 0, altoInterior: H - 2 * e });
  const b = fondo.espesor;

  return {
    piezas: [
      crearPieza(ctx, {
        ...delCuerpo, nombre: 'Lateral', largo: H, ancho: Pc, cantos: DELGADO_LARGO_Y_ANCHO, orientacion: 'lateral',
        en: [{ x: 0, y: 0, z: b }, { x: L - e, y: 0, z: b }],
      }),
      crearPieza(ctx, {
        ...delCuerpo, nombre: 'Piso y techo', largo: Li, ancho: Pc, cantos: DELGADO_1_LARGO, orientacion: 'horizontal',
        en: [{ x: e, y: 0, z: b }, { x: e, y: H - e, z: b }],
      }),
      ...(r > 0
        ? [crearPieza(ctx, {
            ...delCuerpo, nombre: 'Repisa', largo: Li - 2, ancho: Pc - 20, cantos: DELGADO_1_LARGO, orientacion: 'horizontal',
            en: repartir(r, e, H - e, e).map((y) => ({ x: e + 1, y, z: b })),
          })]
        : []),
      crearPieza(ctx, {
        ...delCuerpo, nombre: 'Listón de colgar', largo: Li, ancho: 100, orientacion: 'frontalHorizontal',
        en: [{ x: e, y: H - e - 100, z: b }],
      }),
      ...respaldo.piezas,
      ...(n > 0
        ? [
            crearPieza(ctx, {
              nombre: 'Puerta', grupo: 'frentes', material: frente, cantos: GRUESO_4_LADOS,
              largo: H - g, ancho: redondearAbajo(L / n) - g, orientacion: 'frontalVertical',
              en: serie(n, (i) => ({ x: (i * L) / n + g / 2, y: g / 2, z: A - frente.espesor })),
            }),
          ]
        : []),
    ],
    avisos: [
      ...respaldo.avisos,
      avisoFijarPared('El mueble alto', 'se caiga'),
    ],
    // Piso, techo y listón de colgar, con un lateral en cada extremo.
    uniones: 6,
    datos: { Li: redondearAbajo(Li), Pc: redondearAbajo(Pc) },
  };
}

export const ALTO: FormulaMueble = {
  cantidades: ({ puertas, repisas }) => [['Puertas', puertas, 0], ['Repisas', repisas, 0]],
  calcular,
};
