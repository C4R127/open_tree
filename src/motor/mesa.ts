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
    const faldon = { ...comun, cantidad: 2, ancho: mesaFaldonAlto, espesor: mesaFaldonEspesor };
    return {
      piezas: [
        crearPieza(ctx, { ...comun, nombre: 'Tapa', cantidad: 1, largo: L, ancho: A }),
        crearPieza(ctx, { ...comun, nombre: 'Pata', cantidad: 4, largo: H - madera.espesor, ancho: s, espesor: s }),
        crearPieza(ctx, { ...faldon, nombre: 'Faldón largo', largo: L - 2 * v - 2 * s }),
        crearPieza(ctx, { ...faldon, nombre: 'Faldón corto', largo: A - 2 * v - 2 * s }),
      ],
      avisos: [],
      uniones: 0,
      datos: {},
    };
  },
};
