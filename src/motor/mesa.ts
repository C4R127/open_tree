import type { FormulaMueble } from './despiece';
import { crearPieza } from './piezas';

/** Mesa de madera maciza. Los faldones van a tope entre patas, sin espiga. */
export const MESA: FormulaMueble = {
  cantidades: () => [],
  calcular(ctx) {
    const { cuerpo: madera, parametros } = ctx;
    const { largo: L, alto: H, ancho: A } = ctx.medidas;
    const { mesaPata: s, mesaVuelo: v, mesaFaldonAlto, mesaFaldonEspesor } = parametros;

    const comun = { grupo: 'cuerpo', material: madera } as const;
    const et = madera.espesor;
    const faldon = { ...comun, ancho: mesaFaldonAlto, espesor: mesaFaldonEspesor };
    // Los faldones van bajo la tapa, centrados en el grueso de la pata.
    const yFaldon = H - et - mesaFaldonAlto;
    const centrado = (s - mesaFaldonEspesor) / 2;
    return {
      piezas: [
        crearPieza(ctx, { ...comun, nombre: 'Tapa', largo: L, ancho: A, orientacion: 'horizontal', en: [{ x: 0, y: H - et, z: 0 }] }),
        crearPieza(ctx, {
          ...comun, nombre: 'Pata', largo: H - et, ancho: s, espesor: s, orientacion: 'frontalVertical',
          en: [v, L - v - s].flatMap((x) => [v, A - v - s].map((z) => ({ x, y: 0, z }))),
        }),
        crearPieza(ctx, {
          ...faldon, nombre: 'Faldón largo', largo: L - 2 * v - 2 * s, orientacion: 'frontalHorizontal',
          en: [v, A - v - s].map((z) => ({ x: v + s, y: yFaldon, z: z + centrado })),
        }),
        crearPieza(ctx, {
          ...faldon, nombre: 'Faldón corto', largo: A - 2 * v - 2 * s, orientacion: 'costado',
          en: [v, L - v - s].map((x) => ({ x: x + centrado, y: yFaldon, z: v + s })),
        }),
      ],
      avisos: [],
      uniones: 0,
      datos: {},
    };
  },
};
