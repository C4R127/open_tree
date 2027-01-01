import { agregarCajones } from './cajon';
import type { Despiece, FormulaMueble } from './despiece';
import { apoyosDeDivisores, calcularFondo } from './fondo';
import { redondearAbajo } from './numeros';
import { crearPieza, DELGADO_1_LARGO, GRUESO_4_LADOS, type Contexto } from './piezas';
import { repartir, serie } from './posicion';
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
  /** Alto que ya ocupan los cajones desde el piso de cada módulo. */
  ocupado?: (modulo: number) => number;
}

/** Laterales, piso, techo, divisores, repisas, zócalo y fondo. Lo comparten ropero y estante. */
export function calcularCasco(ctx: Contexto, { modulos: nm, z, Pc, Pi, repisas, ocupado = () => 0 }: DatosCasco) {
  const { largo: L, alto: H } = ctx.medidas;
  const { cuerpo } = ctx;
  const e = cuerpo.espesor;
  const Li = L - 2 * e;
  const Hi = H - z - 2 * e;
  const Am = redondearAbajo((Li - (nm - 1) * e) / nm);

  const delCuerpo = { grupo: 'cuerpo', material: cuerpo, cantos: DELGADO_1_LARGO } as const;
  const respaldo = calcularFondo(ctx, {
    alto: H - z - 2, largo: L - 2, base: z, altoInterior: Hi, apoyos: apoyosDeDivisores(nm - 1, Am, e),
  });
  const b = ctx.fondo.espesor;
  const moduloX = (m: number) => e + m * (Am + e);
  // Las repisas se alternan entre módulos y, dentro de cada uno, se reparten a igual distancia.
  const r = repisas.cantidad;
  const alturas = serie(nm, (m) => repartir(Math.max(0, Math.ceil((r - m) / nm)), z + e + ocupado(m), H - e, e));
  const piezas: Pieza[] = [
    crearPieza(ctx, { ...delCuerpo, nombre: 'Lateral', largo: H, ancho: Pc, orientacion: 'lateral', en: [{ x: 0, y: 0, z: b }, { x: L - e, y: 0, z: b }] }),
    crearPieza(ctx, { ...delCuerpo, nombre: 'Piso y techo', largo: Li, ancho: Pc, orientacion: 'horizontal', en: [{ x: e, y: z, z: b }, { x: e, y: H - e, z: b }] }),
    ...(nm > 1 ? [
          crearPieza(ctx, {
            ...delCuerpo, nombre: 'Divisor', largo: Hi, ancho: Pi, orientacion: 'lateral',
            en: serie(nm - 1, (m) => ({ x: moduloX(m) + Am, y: z + e, z: b })),
          }),
        ] : []),
    ...(r > 0
      ? [
          crearPieza(ctx, {
            ...delCuerpo, nombre: 'Repisa', largo: Am - 2, ancho: repisas.ancho, orientacion: 'horizontal',
            en: serie(r, (i) => ({ x: moduloX(i % nm) + 1, y: alturas[i % nm]![Math.floor(i / nm)]!, z: b })),
          }),
        ]
      : []),
    crearPieza(ctx, { nombre: 'Zócalo', grupo: 'cuerpo', material: cuerpo, largo: Li, ancho: z, orientacion: 'frontalHorizontal', en: [{ x: e, y: 0, z: b + Pc - e }] }),
    ...respaldo.piezas,
  ];
  const datos: Despiece['datos'] = { Li: redondearAbajo(Li), Pc: redondearAbajo(Pc) };
  // Piso, techo y zócalo con los dos laterales; piso y techo con cada divisor.
  const uniones = 6 + 2 * (nm - 1);
  return { Li, Hi, Am, moduloX, despiece: { piezas, avisos: respaldo.avisos, datos, uniones } satisfies Despiece };
}

function calcular(ctx: Contexto): Despiece {
  const { frente, fondo, parametros: p, mueble } = ctx;
  const { largo: L, alto: H, ancho: A } = ctx.medidas;
  const { modulos: nm, sistema, puertas: n, repisas: r, cajones: nc, tubos } = mueble.opciones;
  const { z, g, t } = p;

  const Pc = A - fondo.espesor - (sistema === 'batientes' ? frente.espesor + t : 0);
  const Pi = sistema === 'corredizas' ? Pc - p.corredizaRieles : Pc;
  const e = ctx.cuerpo.espesor;
  const b = fondo.espesor;
  const f = frente.espesor;
  const altoCajon = p.frenteRopero + g;
  const porModulo = Math.max(0, Math.floor((H - z - 2 * e) / altoCajon));
  const { Li, Hi, Am, moduloX, despiece } = calcularCasco(ctx, {
    modulos: nm, z, Pc, Pi, repisas: { cantidad: r, ancho: sistema === 'abierto' ? Pi : Pi - 20 },
    // Los cajones se apilan desde el piso del primer módulo.
    ocupado: (m) => Math.min(porModulo, Math.max(0, nc - m * porModulo)) * altoCajon,
  });
  const { piezas, avisos, datos } = despiece;

  const hoja = { grupo: 'frentes', material: frente, cantos: GRUESO_4_LADOS, orientacion: 'frontalVertical' } as const;
  if (sistema === 'batientes') {
    if (n % nm !== 0) avisos.push(avisoPuertasModulos(nm));
    piezas.push(
      crearPieza(ctx, {
        ...hoja, nombre: 'Puerta', largo: H - z - g, ancho: redondearAbajo(L / n) - g,
        en: serie(n, (i) => ({ x: (i * L) / n + g / 2, y: z + g / 2, z: A - f })),
      }),
    );
  } else if (sistema === 'corredizas') {
    const ancho = (Li + (n - 1) * p.corredizaTraslape) / n;
    piezas.push(
      crearPieza(ctx, {
        ...hoja, nombre: 'Hoja corrediza', largo: Hi - p.corredizaAlto, ancho,
        // Dos rieles: las hojas vecinas van en rieles distintos para poder pisarse.
        en: serie(n, (i) => ({
          x: e + i * (ancho - p.corredizaTraslape),
          y: z + e + p.corredizaAlto / 2,
          z: b + Pi + ((i % 2) + 0.5) * (p.corredizaRieles / 2) - f / 2,
        })),
      }),
    );
  }

  if (nc > 0) {
    if (nc > porModulo * nm) avisos.push(avisoNoEntran('cajones', porModulo));
    agregarCajones(despiece, ctx, {
      Wo: Am, Pd: Pi - f - 2, hf: p.frenteRopero,
      frente: { nombre: 'Frente de cajón interior', largo: Am - 2 * g },
      zFrente: b + Pi - f,
      zCaja: b + Pi - f,
      lugares: serie(nc, (i) => {
        const x = moduloX(Math.floor(i / Math.max(1, porModulo)));
        return { x: x + g, y: z + e + (i % Math.max(1, porModulo)) * altoCajon + g, hueco: x };
      }),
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
