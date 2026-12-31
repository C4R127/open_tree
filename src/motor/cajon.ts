import { CORREDERAS } from '../catalogo/parametros';
import type { Despiece } from './despiece';
import { redondearAbajo } from './numeros';
import { crearPieza, DELGADO_1_LARGO, GRUESO_4_LADOS, type Contexto } from './piezas';
import type { Parametros } from './tipos';
import { avisoFrenteBajo, avisoSinCorredera } from './validar';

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

interface GrupoCajones extends Omit<HuecoCajon, 'e'> {
  cantidad: number;
  frente: { nombre: string; largo: number };
}

/** Agrega al despiece `cantidad` cajones iguales, con su frente, su caja y sus avisos. */
export function agregarCajones(despiece: Despiece, ctx: Contexto, { Wo, cantidad, frente, ...hueco }: GrupoCajones): void {
  const { cuerpo, fondo, parametros } = ctx;
  const hf = redondearAbajo(hueco.hf);
  const Pd = redondearAbajo(hueco.Pd);
  if (hf < parametros.frenteCajonMin) despiece.avisos.push(avisoFrenteBajo(hf, parametros));

  const caja = calcularCajon({ Wo, Pd, hf, e: cuerpo.espesor }, parametros);
  if (!caja) {
    despiece.avisos.push(avisoSinCorredera(Pd));
    return;
  }
  const deCaja = { grupo: 'cajones', material: cuerpo, cantos: DELGADO_1_LARGO } as const;
  despiece.piezas.push(
    crearPieza(ctx, {
      nombre: frente.nombre, grupo: 'frentes', material: ctx.frente, cantos: GRUESO_4_LADOS, cantidad, largo: frente.largo, ancho: hf,
      // La veta horizontal corre a lo ancho del mueble, que es el largo del frente.
      veta: ctx.mueble.opciones.vetaCajones === 'vertical' ? 'ancho' : 'largo',
    }),
    crearPieza(ctx, { ...deCaja, nombre: 'Lateral de cajón', cantidad: 2 * cantidad, largo: caja.Lc, ancho: caja.hb }),
    crearPieza(ctx, { ...deCaja, nombre: 'Frente interior y trasera', cantidad: 2 * cantidad, largo: caja.largoFrente, ancho: caja.hb }),
    crearPieza(ctx, { nombre: 'Fondo de cajón', grupo: 'cajones', cantidad, largo: caja.anchoFondo, ancho: caja.Lc, material: fondo }),
  );
  despiece.datos.corredera = caja.Lc;
}
