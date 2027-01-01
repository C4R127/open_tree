import { agregarCajones } from './cajon';
import type { Despiece, FormulaMueble } from './despiece';
import { redondearAbajo } from './numeros';
import { crearPieza, DELGADO_1_LARGO, DELGADO_2_LARGOS, GRUESO_4_LADOS } from './piezas';
import { serie } from './posicion';

/** Escritorio de tablero, con cajonera opcional a un lado. Los frentes van embutidos. */
export const ESCRITORIO: FormulaMueble = {
  cantidades: ({ cajonera, cajones }) => (cajonera ? [['Cajones', cajones, 1]] : []),
  calcular(ctx) {
    const { cuerpo, frente, parametros, mueble } = ctx;
    const { largo: L, alto: H, ancho: A } = ctx.medidas;
    const { g, cajoneraLargo: wc, cajoneraAlto: hj } = parametros;
    const { cajonera, cajones: nc } = mueble.opciones;
    const e = cuerpo.espesor;

    const Hl = H - e;
    const Pl = A - 20;
    const Li = L - 2 * e;

    // La cajonera va a la derecha y la tapa sobresale por delante.
    const xCajonera = L - e - wc;
    const yCajonera = Hl - hj;

    const delCuerpo = { grupo: 'cuerpo', material: cuerpo, cantos: DELGADO_1_LARGO } as const;
    const despiece: Despiece = {
      piezas: [
        crearPieza(ctx, { ...delCuerpo, nombre: 'Tapa', largo: L, ancho: A, cantos: GRUESO_4_LADOS, orientacion: 'horizontal', en: [{ x: 0, y: Hl, z: 0 }] }),
        crearPieza(ctx, {
          ...delCuerpo, nombre: 'Lateral', largo: Hl, ancho: Pl, cantos: DELGADO_2_LARGOS, orientacion: 'lateral',
          en: [{ x: 0, y: 0, z: 0 }, { x: L - e, y: 0, z: 0 }],
        }),
        crearPieza(ctx, {
          ...delCuerpo, nombre: 'Faldón trasero', largo: cajonera ? Li - wc - e : Li, ancho: 300, orientacion: 'frontalHorizontal',
          en: [{ x: e, y: Hl - 300, z: 0 }],
        }),
      ],
      avisos: [],
      // Faldón entre sus dos apoyos y tapa sobre los laterales. La cajonera suma el apoyo de la tapa
      // en su divisor y los dos extremos del piso y de la trasera.
      uniones: cajonera ? 9 : 4,
      datos: { Li: redondearAbajo(Li), Pc: redondearAbajo(Pl) },
    };
    if (!cajonera) return despiece;

    despiece.piezas.push(
      crearPieza(ctx, {
        ...delCuerpo, nombre: 'Divisor de cajonera', largo: Hl, ancho: Pl, cantos: DELGADO_2_LARGOS, orientacion: 'lateral',
        en: [{ x: xCajonera - e, y: 0, z: 0 }],
      }),
      crearPieza(ctx, { ...delCuerpo, nombre: 'Piso de cajonera', largo: wc, ancho: Pl, orientacion: 'horizontal', en: [{ x: xCajonera, y: yCajonera - e, z: 0 }] }),
      crearPieza(ctx, {
        nombre: 'Trasera de cajonera', grupo: 'cuerpo', material: cuerpo, largo: hj, ancho: wc, orientacion: 'frontalVertical',
        en: [{ x: xCajonera, y: yCajonera, z: 0 }],
      }),
    );
    const hf = redondearAbajo((hj - (nc + 1) * g) / nc);
    agregarCajones(despiece, ctx, {
      Wo: wc, Pd: Pl - 2 * e - 2, hf,
      frente: { nombre: 'Frente de cajón', largo: wc - 2 * g },
      zFrente: Pl - frente.espesor,
      zCaja: Pl - frente.espesor,
      lugares: serie(nc, (i) => ({ x: xCajonera + g, y: yCajonera + g + i * (hf + g), hueco: xCajonera })),
    });
    return despiece;
  },
};
