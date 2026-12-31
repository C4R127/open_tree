import { CORREDERAS } from '../catalogo/parametros';
import { crearPieza, DELGADO_1_LARGO, type Contexto } from './piezas';
import type { Parametros, Pieza } from './tipos';

interface HuecoCajon {
  /** Largo libre del hueco. */
  Wo: number;
  /** Profundidad disponible. */
  Pd: number;
  /** Alto del frente. */
  hf: number;
  /** Espesor del tablero de la caja. */
  e: number;
}

export interface CajaCajon {
  /** Largo de corredera, que es también la profundidad de la caja. */
  Lc: number;
  /** Alto de la caja. */
  hb: number;
  largoFrente: number;
  anchoFondo: number;
}

/** Medidas de la caja, o `null` si ninguna corredera entra en la profundidad. */
export function calcularCajon({ Wo, Pd, hf, e }: HuecoCajon, { hc }: Parametros): CajaCajon | null {
  const Lc = Math.max(...CORREDERAS.filter((largo) => largo <= Pd - 10));
  if (!Number.isFinite(Lc)) return null;
  const Wb = Wo - 2 * hc;
  return {
    Lc,
    hb: Math.min(250, Math.max(80, Math.floor(hf - 40))),
    largoFrente: Wb - 2 * e,
    anchoFondo: Wb,
  };
}

/** Piezas de `cantidad` cajas iguales. El frente visible lo agrega cada mueble. */
export function piezasDeCajon(ctx: Contexto, caja: CajaCajon, cantidad: number): Pieza[] {
  const { cuerpo, fondo } = ctx;
  const comun = { grupo: 'cajones', material: cuerpo, cantos: DELGADO_1_LARGO } as const;
  return [
    crearPieza(ctx, { ...comun, nombre: 'Lateral de cajón', cantidad: 2 * cantidad, largo: caja.Lc, ancho: caja.hb }),
    crearPieza(ctx, { ...comun, nombre: 'Frente interior y trasera', cantidad: 2 * cantidad, largo: caja.largoFrente, ancho: caja.hb }),
    crearPieza(ctx, { nombre: 'Fondo de cajón', grupo: 'cajones', cantidad, largo: caja.anchoFondo, ancho: caja.Lc, material: fondo }),
  ];
}
