import { agregarCajones } from './cajon';
import type { Despiece, FormulaMueble } from './despiece';
import { apoyosDeDivisores, calcularFondo } from './fondo';
import { redondearAbajo } from './numeros';
import { crearPieza, DELGADO_1_LARGO, GRUESO_4_LADOS, type Contexto } from './piezas';
import type { Pieza } from './tipos';
import { avisoArmarDePie, avisoCajonesTrasPuertas, avisoNoEntran, avisoPuertasModulos, avisoRoperoAngosto } from './validar';

interface DatosCasco {
  modulos: number;
  z: number;
  /** Profundidad de laterales, piso y techo. */
  Pc: number;
  /** Profundidad de divisores y repisas. */
  Pi: number;
  repisas: { cantidad: number; ancho: number };
}

/** Laterales, piso, techo, divisores, repisas, zócalo y fondo. Lo comparten ropero y estante. */
export function calcularCasco(ctx: Contexto, { modulos: nm, z, Pc, Pi, repisas }: DatosCasco) {
  const { largo: L, alto: H } = ctx.medidas;
  const { cuerpo } = ctx;
  const e = cuerpo.espesor;
  const Li = L - 2 * e;
  const Hi = H - z - 2 * e;
  const Am = redondearAbajo((Li - (nm - 1) * e) / nm);

  const delCuerpo = { grupo: 'cuerpo', material: cuerpo, cantos: DELGADO_1_LARGO } as const;
  const respaldo = calcularFondo(ctx, {
    alto: H - z - 2, largo: L - 2, altoInterior: Hi, apoyos: apoyosDeDivisores(nm - 1, Am, e),
  });
  const piezas: Pieza[] = [
    crearPieza(ctx, { ...delCuerpo, nombre: 'Lateral', cantidad: 2, largo: H, ancho: Pc }),
    crearPieza(ctx, { ...delCuerpo, nombre: 'Piso y techo', cantidad: 2, largo: Li, ancho: Pc }),
    ...(nm > 1 ? [crearPieza(ctx, { ...delCuerpo, nombre: 'Divisor', cantidad: nm - 1, largo: Hi, ancho: Pi })] : []),
    ...(repisas.cantidad > 0
      ? [crearPieza(ctx, { ...delCuerpo, nombre: 'Repisa', cantidad: repisas.cantidad, largo: Am - 2, ancho: repisas.ancho })]
      : []),
    crearPieza(ctx, { nombre: 'Zócalo', grupo: 'cuerpo', material: cuerpo, cantidad: 1, largo: Li, ancho: z }),
    ...respaldo.piezas,
  ];
  const datos: Despiece['datos'] = { Li: redondearAbajo(Li), Pc: redondearAbajo(Pc) };
  // Piso, techo y zócalo con los dos laterales; piso y techo con cada divisor.
  const uniones = 6 + 2 * (nm - 1);
  return { Li, Hi, Am, despiece: { piezas, avisos: respaldo.avisos, datos, uniones } satisfies Despiece };
}

function calcular(ctx: Contexto): Despiece {
  const { frente, fondo, parametros: p, mueble } = ctx;
  const { largo: L, alto: H, ancho: A } = ctx.medidas;
  const { modulos: nm, sistema, puertas: n, repisas: r, cajones: nc, tubos } = mueble.opciones;
  const { z, g, t } = p;

  const Pc = A - fondo.espesor - (sistema === 'batientes' ? frente.espesor + t : 0);
  const Pi = sistema === 'corredizas' ? Pc - p.corredizaRieles : Pc;
  const { Li, Hi, Am, despiece } = calcularCasco(ctx, {
    modulos: nm, z, Pc, Pi, repisas: { cantidad: r, ancho: sistema === 'abierto' ? Pi : Pi - 20 },
  });
  const { piezas, avisos, datos } = despiece;

  const hoja = { grupo: 'frentes', material: frente, cantos: GRUESO_4_LADOS, cantidad: n } as const;
  if (sistema === 'batientes') {
    if (n % nm !== 0) avisos.push(avisoPuertasModulos(nm));
    piezas.push(crearPieza(ctx, { ...hoja, nombre: 'Puerta', largo: H - z - g, ancho: redondearAbajo(L / n) - g }));
  } else if (sistema === 'corredizas') {
    piezas.push(
      crearPieza(ctx, { ...hoja, nombre: 'Hoja corrediza', largo: Hi - p.corredizaAlto, ancho: (Li + (n - 1) * p.corredizaTraslape) / n }),
    );
  }

  if (nc > 0) {
    const porModulo = Math.floor(Hi / (p.frenteRopero + g));
    if (nc > porModulo * nm) avisos.push(avisoNoEntran('cajones', Math.max(0, porModulo)));
    agregarCajones(despiece, ctx, {
      Wo: Am, Pd: Pi - frente.espesor - 2, hf: p.frenteRopero, cantidad: nc,
      frente: { nombre: 'Frente de cajón interior', largo: Am - 2 * g },
    });
    if (sistema === 'batientes') avisos.push(avisoCajonesTrasPuertas());
  }
  if (tubos > 0) datos.tubo = { largo: redondearAbajo(Am - 4), cantidad: tubos * mueble.cantidad };

  const techo = mueble.origen === 'hueco' && mueble.opciones.llegaAlTecho ? mueble.medidas.alto : p.techo;
  const diagonal = Math.hypot(H, A);
  if (diagonal >= techo) avisos.push(avisoArmarDePie(Math.ceil(diagonal), techo));
  if (A < p.roperoAnchoMin) avisos.push(avisoRoperoAngosto(p.roperoAnchoMin));
  return despiece;
}

export const ROPERO: FormulaMueble = {
  cantidades: ({ modulos, sistema, puertas, repisas, cajones, tubos }) => [
    ['Módulos', modulos, 1],
    ...(sistema === 'batientes' ? ([['Puertas', puertas, 1]] as [string, number, number][]) : []),
    ...(sistema === 'corredizas' ? ([['Hojas corredizas', puertas, 2]] as [string, number, number][]) : []),
    ['Repisas', repisas, 0],
    ['Cajones', cajones, 0],
    ['Tubos', tubos, 0],
  ],
  calcular,
};
