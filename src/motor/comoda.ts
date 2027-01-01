import { agregarCajones } from './cajon';
import type { Despiece, FormulaMueble } from './despiece';
import { apoyosDeDivisores, calcularFondo } from './fondo';
import { redondearAbajo } from './numeros';
import { crearPieza, DELGADO_1_LARGO, GRUESO_LARGO_Y_ANCHOS } from './piezas';
import { serie } from './posicion';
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

    const b = fondo.espesor;
    const columnaX = (c: number) => e + c * (Wo + e);

    const delCuerpo = { grupo: 'cuerpo', material: cuerpo, cantos: DELGADO_1_LARGO } as const;
    const respaldo = calcularFondo(ctx, {
      alto: hv - 2, largo: L - 2, base: z, altoInterior: hv - e, apoyos: apoyosDeDivisores(col - 1, Wo, e), horizontal: true,
    });
    const despiece: Despiece = {
      piezas: [
        crearPieza(ctx, { ...delCuerpo, nombre: 'Tapa', largo: L, ancho: A, cantos: GRUESO_LARGO_Y_ANCHOS, orientacion: 'horizontal', en: [{ x: 0, y: Hl, z: 0 }] }),
        crearPieza(ctx, { ...delCuerpo, nombre: 'Lateral', largo: Hl, ancho: Pc, orientacion: 'lateral', en: [{ x: 0, y: 0, z: b }, { x: L - e, y: 0, z: b }] }),
        crearPieza(ctx, { ...delCuerpo, nombre: 'Piso', largo: Li, ancho: Pc, orientacion: 'horizontal', en: [{ x: e, y: z, z: b }] }),
        ...(col > 1 ? [
              crearPieza(ctx, {
                ...delCuerpo, nombre: 'Divisor', largo: hv - e, ancho: Pc, orientacion: 'lateral',
                en: serie(col - 1, (c) => ({ x: columnaX(c) + Wo, y: z + e, z: b })),
              }),
            ] : []),
        crearPieza(ctx, { nombre: 'Zócalo', grupo: 'cuerpo', material: cuerpo, largo: Li, ancho: z, orientacion: 'frontalHorizontal', en: [{ x: e, y: 0, z: b + Pc - e }] }),
        ...respaldo.piezas,
      ],
      avisos: [...respaldo.avisos, avisoFijarPared('La cómoda', 'se vuelque')],
      // Tapa, piso y zócalo con los dos laterales; tapa y piso con cada divisor.
      uniones: 6 + 2 * (col - 1),
      datos: { Li: redondearAbajo(Li), Pc: redondearAbajo(Pc) },
    };
    agregarCajones(despiece, ctx, {
      Wo, Pd: Pc, hf: redondearAbajo(hv / nc) - g,
      frente: { nombre: 'Frente de cajón', largo: redondearAbajo(L / col) - g },
      zFrente: A - frente.espesor,
      zCaja: b + Pc,
      lugares: serie(nc * col, (i) => {
        const c = Math.floor(i / nc);
        return { x: (c * L) / col + g / 2, y: z + ((i % nc) * hv) / nc + g / 2, hueco: columnaX(c) };
      }),
    });
    return despiece;
  },
};
