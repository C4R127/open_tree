import { agregarCajones } from './cajon';
import type { Despiece, FormulaMueble } from './despiece';
import { calcularFondo } from './fondo';
import { redondearAbajo } from './numeros';
import { crearPieza, DELGADO_1_LARGO, GRUESO_4_LADOS, type Contexto } from './piezas';
import { repartir, serie } from './posicion';

/** Mueble bajo de cocina. Los laterales apoyan sobre patas y el piso va entre ellos. */
function calcular(ctx: Contexto): Despiece {
  const { cuerpo, frente, fondo, parametros } = ctx;
  const { largo: L, alto: H, ancho: A } = ctx.medidas;
  const { z, tc, g, t } = parametros;
  const { puertas: n, repisas: r, cajones: nc } = ctx.mueble.opciones;
  const conCajones = ctx.mueble.opciones.frente === 'cajones';
  const e = cuerpo.espesor;

  const Hc = H - z - tc;
  const Li = L - 2 * e;
  const Pc = A - fondo.espesor - (conCajones || n > 0 ? frente.espesor + t : 0);

  const delCuerpo = { grupo: 'cuerpo', material: cuerpo, cantos: DELGADO_1_LARGO } as const;
  const delFrente = { grupo: 'frentes', material: frente, cantos: GRUESO_4_LADOS } as const;
  const respaldo = calcularFondo(ctx, { alto: Hc - 2, largo: L - 2, base: z, altoInterior: Hc - 2 * e });
  const b = fondo.espesor;
  const zFrente = A - frente.espesor;

  const despiece: Despiece = {
    piezas: [
      crearPieza(ctx, { ...delCuerpo, nombre: 'Lateral', largo: Hc, ancho: Pc, orientacion: 'lateral', en: [{ x: 0, y: z, z: b }, { x: L - e, y: z, z: b }] }),
      crearPieza(ctx, { ...delCuerpo, nombre: 'Piso', largo: Li, ancho: Pc, orientacion: 'horizontal', en: [{ x: e, y: z, z: b }] }),
      crearPieza(ctx, {
        ...delCuerpo, nombre: 'Amarre superior', largo: Li, ancho: 100, orientacion: 'horizontal',
        en: [{ x: e, y: z + Hc - e, z: b + Pc - 100 }, { x: e, y: z + Hc - e, z: b }],
      }),
      ...(!conCajones && r > 0
        ? [crearPieza(ctx, {
            ...delCuerpo, nombre: 'Repisa', largo: Li - 2, ancho: Pc - 20, orientacion: 'horizontal',
            en: repartir(r, z + e, z + Hc - e, e).map((y) => ({ x: e + 1, y, z: b })),
          })]
        : []),
      ...respaldo.piezas,
      crearPieza(ctx, {
        ...delCuerpo, nombre: 'Zócalo', largo: L, ancho: z - 2, orientacion: 'frontalHorizontal',
        // Retirado del frente para que entren los pies.
        en: [{ x: 0, y: 0, z: Math.max(0, b + Pc - 50 - e) }],
      }),
    ],
    avisos: respaldo.avisos,
    // Piso y dos amarres, con un lateral en cada extremo. El zócalo va clipado a las patas.
    uniones: 6,
    datos: { Li: redondearAbajo(Li), Pc: redondearAbajo(Pc) },
  };

  if (!conCajones) {
    if (n > 0) {
      despiece.piezas.push(
        crearPieza(ctx, {
          ...delFrente, nombre: 'Puerta', largo: Hc - g, ancho: redondearAbajo(L / n) - g, orientacion: 'frontalVertical',
          en: serie(n, (i) => ({ x: (i * L) / n + g / 2, y: z + g / 2, z: zFrente })),
        }),
      );
    }
    return despiece;
  }

  const hf = redondearAbajo(Hc / nc) - g;
  agregarCajones(despiece, ctx, {
    Wo: Li, Pd: Pc, hf, frente: { nombre: 'Frente de cajón', largo: L - g }, zFrente, zCaja: b + Pc,
    lugares: serie(nc, (i) => ({ x: g / 2, y: z + (i * Hc) / nc + g / 2, hueco: e })),
  });
  return despiece;
}

export const BAJO: FormulaMueble = {
  cantidades: ({ frente, cajones, puertas, repisas }) =>
    frente === 'cajones' ? [['Cajones', cajones, 1]] : [['Puertas', puertas, 0], ['Repisas', repisas, 0]],
  calcular,
};
