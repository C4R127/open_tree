import { agregarCajones } from './cajon';
import type { Despiece, FormulaMueble } from './despiece';
import { redondearAbajo } from './numeros';
import { crearPieza, DELGADO_1_LARGO, DELGADO_2_LARGOS, GRUESO_4_LADOS } from './piezas';

/** Escritorio de tablero, con cajonera opcional a un lado. Los frentes van embutidos. */
export const ESCRITORIO: FormulaMueble = {
  cantidades: ({ cajonera, cajones }) => (cajonera ? [['Cajones', cajones, 1]] : []),
  calcular(ctx) {
    const { cuerpo, parametros, mueble } = ctx;
    const { largo: L, alto: H, ancho: A } = ctx.medidas;
    const { g, cajoneraLargo: wc, cajoneraAlto: hj } = parametros;
    const { cajonera, cajones: nc } = mueble.opciones;
    const e = cuerpo.espesor;

    const Hl = H - e;
    const Pl = A - 20;
    const Li = L - 2 * e;

    const delCuerpo = { grupo: 'cuerpo', material: cuerpo, cantos: DELGADO_1_LARGO } as const;
    const despiece: Despiece = {
      piezas: [
        crearPieza(ctx, { ...delCuerpo, nombre: 'Tapa', cantidad: 1, largo: L, ancho: A, cantos: GRUESO_4_LADOS }),
        crearPieza(ctx, { ...delCuerpo, nombre: 'Lateral', cantidad: 2, largo: Hl, ancho: Pl, cantos: DELGADO_2_LARGOS }),
        crearPieza(ctx, { ...delCuerpo, nombre: 'Faldón trasero', cantidad: 1, largo: cajonera ? Li - wc - e : Li, ancho: 300 }),
      ],
      avisos: [],
      // Faldón entre sus dos apoyos y tapa sobre los laterales. La cajonera suma el apoyo de la tapa
      // en su divisor y los dos extremos del piso y de la trasera.
      uniones: cajonera ? 9 : 4,
      datos: { Li: redondearAbajo(Li), Pc: redondearAbajo(Pl) },
    };
    if (!cajonera) return despiece;

    despiece.piezas.push(
      crearPieza(ctx, { ...delCuerpo, nombre: 'Divisor de cajonera', cantidad: 1, largo: Hl, ancho: Pl, cantos: DELGADO_2_LARGOS }),
      crearPieza(ctx, { ...delCuerpo, nombre: 'Piso de cajonera', cantidad: 1, largo: wc, ancho: Pl }),
      crearPieza(ctx, { nombre: 'Trasera de cajonera', grupo: 'cuerpo', material: cuerpo, cantidad: 1, largo: hj, ancho: wc }),
    );
    agregarCajones(despiece, ctx, {
      Wo: wc, Pd: Pl - 2 * e - 2, hf: redondearAbajo((hj - (nc + 1) * g) / nc), cantidad: nc,
      frente: { nombre: 'Frente de cajón', largo: wc - 2 * g },
    });
    return despiece;
  },
};
