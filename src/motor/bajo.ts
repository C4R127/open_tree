import { agregarCajones } from './cajon';
import type { Despiece, FormulaMueble } from './despiece';
import { calcularFondo } from './fondo';
import { redondearAbajo } from './numeros';
import { crearPieza, DELGADO_1_LARGO, GRUESO_4_LADOS, type Contexto } from './piezas';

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
  const respaldo = calcularFondo(ctx, { alto: Hc - 2, largo: L - 2, altoInterior: Hc - 2 * e });

  const despiece: Despiece = {
    piezas: [
      crearPieza(ctx, { ...delCuerpo, nombre: 'Lateral', cantidad: 2, largo: Hc, ancho: Pc }),
      crearPieza(ctx, { ...delCuerpo, nombre: 'Piso', cantidad: 1, largo: Li, ancho: Pc }),
      crearPieza(ctx, { ...delCuerpo, nombre: 'Amarre superior', cantidad: 2, largo: Li, ancho: 100 }),
      ...(!conCajones && r > 0
        ? [crearPieza(ctx, { ...delCuerpo, nombre: 'Repisa', cantidad: r, largo: Li - 2, ancho: Pc - 20 })]
        : []),
      ...respaldo.piezas,
      crearPieza(ctx, { ...delCuerpo, nombre: 'Zócalo', cantidad: 1, largo: L, ancho: z - 2 }),
    ],
    avisos: respaldo.avisos,
    // Piso y dos amarres, con un lateral en cada extremo. El zócalo va clipado a las patas.
    uniones: 6,
    datos: { Li: redondearAbajo(Li), Pc: redondearAbajo(Pc) },
  };

  if (!conCajones) {
    if (n > 0) {
      despiece.piezas.push(
        crearPieza(ctx, { ...delFrente, nombre: 'Puerta', cantidad: n, largo: Hc - g, ancho: redondearAbajo(L / n) - g }),
      );
    }
    return despiece;
  }

  const hf = redondearAbajo(Hc / nc) - g;
  agregarCajones(despiece, ctx, { Wo: Li, Pd: Pc, hf, cantidad: nc, frente: { nombre: 'Frente de cajón', largo: L - g } });
  return despiece;
}

export const BAJO: FormulaMueble = {
  cantidades: ({ frente, cajones, puertas, repisas }) =>
    frente === 'cajones' ? [['Cajones', cajones, 1]] : [['Puertas', puertas, 0], ['Repisas', repisas, 0]],
  calcular,
};
