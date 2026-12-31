import { agregarCajones } from './cajon';
import type { Despiece, FormulaMueble } from './despiece';
import { apoyosDeDivisores, calcularFondo } from './fondo';
import { redondearAbajo } from './numeros';
import { crearPieza, DELGADO_1_LARGO, GRUESO_LARGO_Y_ANCHOS } from './piezas';
import { avisoFijarPared } from './validar';

/** Cómoda: la tapa va sobre los laterales y los cajones forman columnas iguales. */
export const COMODA: FormulaMueble = {
  cantidades: ({ columnas, cajones }) => [['Columnas', columnas, 1], ['Cajones por columna', cajones, 1]],
  calcular(ctx) {
    const { cuerpo, frente, fondo, parametros } = ctx;
    const { largo: L, alto: H, ancho: A } = ctx.medidas;
    const { z, g, t } = parametros;
    const { columnas: col, cajones: nc } = ctx.mueble.opciones;
    const e = cuerpo.espesor;

    const Hl = H - e;
    const hv = Hl - z;
    const Li = L - 2 * e;
    const Pc = A - fondo.espesor - frente.espesor - t;
    const Wo = redondearAbajo((Li - (col - 1) * e) / col);

    const delCuerpo = { grupo: 'cuerpo', material: cuerpo, cantos: DELGADO_1_LARGO } as const;
    const respaldo = calcularFondo(ctx, {
      alto: hv - 2, largo: L - 2, altoInterior: hv - e, apoyos: apoyosDeDivisores(col - 1, Wo, e), horizontal: true,
    });
    const despiece: Despiece = {
      piezas: [
        crearPieza(ctx, { ...delCuerpo, nombre: 'Tapa', cantidad: 1, largo: L, ancho: A, cantos: GRUESO_LARGO_Y_ANCHOS }),
        crearPieza(ctx, { ...delCuerpo, nombre: 'Lateral', cantidad: 2, largo: Hl, ancho: Pc }),
        crearPieza(ctx, { ...delCuerpo, nombre: 'Piso', cantidad: 1, largo: Li, ancho: Pc }),
        ...(col > 1 ? [crearPieza(ctx, { ...delCuerpo, nombre: 'Divisor', cantidad: col - 1, largo: hv - e, ancho: Pc })] : []),
        crearPieza(ctx, { nombre: 'Zócalo', grupo: 'cuerpo', material: cuerpo, cantidad: 1, largo: Li, ancho: z }),
        ...respaldo.piezas,
      ],
      avisos: [...respaldo.avisos, avisoFijarPared('La cómoda', 'se vuelque')],
      // Tapa, piso y zócalo con los dos laterales; tapa y piso con cada divisor.
      uniones: 6 + 2 * (col - 1),
      datos: { Li: redondearAbajo(Li), Pc: redondearAbajo(Pc) },
    };
    agregarCajones(despiece, ctx, {
      Wo, Pd: Pc, hf: redondearAbajo(hv / nc) - g, cantidad: nc * col,
      frente: { nombre: 'Frente de cajón', largo: redondearAbajo(L / col) - g },
    });
    return despiece;
  },
};
