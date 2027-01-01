import { areaUtil } from '../motor/plancha';
import type { Configuracion, Pieza } from '../motor/tipos';

/** Medidas en mm desde la esquina de la plancha. `largo` corre a lo largo de la plancha, que es la veta. */
export interface Rectangulo {
  x: number;
  y: number;
  largo: number;
  ancho: number;
}

export interface PiezaColocada extends Rectangulo {
  /** Único en todo el proyecto. */
  id: string;
  /** Nombre de la pieza, con número si hay varias iguales. */
  nombre: string;
  mueble: string;
  muebleId: string;
  /** Medida de corte de la pieza, sin importar cómo quedó puesta. */
  corte: { largo: number; ancho: number };
  girada: boolean;
}

export interface Retazo extends Rectangulo {
  /** Alcanza el tamaño mínimo para guardarlo. */
  util: boolean;
}

export interface Plancha {
  piezas: PiezaColocada[];
  retazos: Retazo[];
  /** Material que se lleva el disco. */
  cortes: Rectangulo[];
}

export interface GrupoPlano {
  materialId: string;
  espesor: number;
  planchas: Plancha[];
  /** Área de las piezas sobre el área total de las planchas, en %. */
  aprovechamiento: number;
  /** Pasa de `MAXIMO_PIEZAS` y no se calculó. */
  demasiadas: boolean;
}

export interface Plano {
  grupos: GrupoPlano[];
  /** Piezas de madera maciza, que se piden a medida y no van en planchas. */
  aMedida: number;
}

export interface PiezasDelPlano {
  nombre: string;
  piezas: Pieza[];
}

/** Más piezas de un mismo material tardarían demasiado. */
export const MAXIMO_PIEZAS = 3000;

const EPS = 1e-6;

interface PorColocar {
  id: string;
  nombre: string;
  mueble: string;
  muebleId: string;
  corte: { largo: number; ancho: number };
  /** Medidas al ponerla sin girar. */
  largo: number;
  ancho: number;
  puedeGirar: boolean;
}

type Sentido = 'horizontal' | 'vertical';

const ORDENES: ((p: PorColocar) => number)[] = [
  (p) => p.largo,
  (p) => p.ancho,
  (p) => p.largo * p.ancho,
  (p) => Math.max(p.largo, p.ancho),
];

/** Divide lo que sobra de `libre` tras poner una pieza en su esquina. Cada corte va de lado a lado de `libre`. */
function dividir(libre: Rectangulo, largo: number, ancho: number, disco: number, sentido: Sentido) {
  const sobraLargo = libre.largo - largo;
  const sobraAncho = libre.ancho - ancho;
  const altoDerecha = sentido === 'horizontal' ? ancho : libre.ancho;
  const largoAbajo = sentido === 'horizontal' ? libre.largo : largo;
  const cortes: Rectangulo[] = [];
  const libres: Rectangulo[] = [];

  if (sobraLargo > EPS) {
    const corte = Math.min(disco, sobraLargo);
    const x = libre.x + largo;
    if (corte > 0) cortes.push({ x, y: libre.y, largo: corte, ancho: altoDerecha });
    if (sobraLargo - corte > EPS) libres.push({ x: x + corte, y: libre.y, largo: sobraLargo - corte, ancho: altoDerecha });
  }
  if (sobraAncho > EPS) {
    const corte = Math.min(disco, sobraAncho);
    const y = libre.y + ancho;
    if (corte > 0) cortes.push({ x: libre.x, y, largo: largoAbajo, ancho: corte });
    if (sobraAncho - corte > EPS) libres.push({ x: libre.x, y: y + corte, largo: largoAbajo, ancho: sobraAncho - corte });
  }
  return { cortes, libres };
}

interface PlanchaAbierta {
  piezas: PiezaColocada[];
  cortes: Rectangulo[];
  libres: Rectangulo[];
}

/** Coloca las piezas, ya ordenadas, siempre donde sobre menos área. */
function colocar(piezas: PorColocar[], entera: Rectangulo, disco: number, sentido: Sentido): PlanchaAbierta[] {
  const planchas: PlanchaAbierta[] = [];

  for (const pieza of piezas) {
    let mejor: { plancha: PlanchaAbierta; indice: number; girada: boolean; sobra: number } | undefined;
    const probar = (plancha: PlanchaAbierta) =>
      plancha.libres.forEach((libre, indice) => {
        const sobra = libre.largo * libre.ancho - pieza.largo * pieza.ancho;
        if (sobra < -1 || (mejor && sobra >= mejor.sobra - EPS)) return;
        const cabe = (largo: number, ancho: number) => largo <= libre.largo + EPS && ancho <= libre.ancho + EPS;
        if (cabe(pieza.largo, pieza.ancho)) mejor = { plancha, indice, girada: false, sobra };
        else if (pieza.puedeGirar && cabe(pieza.ancho, pieza.largo)) mejor = { plancha, indice, girada: true, sobra };
      });

    planchas.forEach(probar);
    if (!mejor) {
      const nueva: PlanchaAbierta = { piezas: [], cortes: [], libres: [entera] };
      planchas.push(nueva);
      probar(nueva);
    }
    // El motor ya rechazó con un mensaje las piezas que no caben en una plancha vacía.
    if (!mejor) throw new Error(`${pieza.nombre} no cabe en la plancha`);

    const { plancha, indice, girada } = mejor;
    const [libre] = plancha.libres.splice(indice, 1) as [Rectangulo];
    const [largo, ancho] = girada ? [pieza.ancho, pieza.largo] : [pieza.largo, pieza.ancho];
    const { id, nombre, mueble, muebleId, corte } = pieza;
    plancha.piezas.push({ id, nombre, mueble, muebleId, corte, girada, x: libre.x, y: libre.y, largo, ancho });
    const resto = dividir(libre, largo, ancho, disco, sentido);
    plancha.cortes.push(...resto.cortes);
    plancha.libres.push(...resto.libres);
  }
  return planchas;
}

const area = (r: { largo: number; ancho: number }) => r.largo * r.ancho;

/** Prueba las ocho combinaciones: gana la de menos planchas y, si empatan, la del retazo útil más grande. */
function optimizar(piezas: PorColocar[], entera: Rectangulo, disco: number, retazoMin: number): Plancha[] {
  let mejor: { planchas: Plancha[]; retazoMayor: number } | undefined;
  for (const orden of ORDENES) {
    const ordenadas = piezas.toSorted((a, b) => orden(b) - orden(a) || area(b) - area(a));
    for (const sentido of ['horizontal', 'vertical'] as const) {
      const planchas = colocar(ordenadas, entera, disco, sentido).map(({ libres, ...plancha }): Plancha => ({
        ...plancha,
        retazos: libres
          .map((r) => ({ ...r, util: r.largo >= retazoMin - EPS && r.ancho >= retazoMin - EPS }))
          .sort((a, b) => area(b) - area(a)),
      }));
      const retazoMayor = planchas.flatMap((p) => p.retazos).reduce((max, r) => (r.util ? Math.max(max, area(r)) : max), 0);
      if (
        !mejor ||
        planchas.length < mejor.planchas.length ||
        (planchas.length === mejor.planchas.length && retazoMayor > mejor.retazoMayor + EPS)
      ) {
        mejor = { planchas, retazoMayor };
      }
    }
  }
  return mejor!.planchas;
}

/** Plano de corte de todo el proyecto, con un grupo por material. Función pura. */
export function calcularPlano(muebles: PiezasDelPlano[], { parametros: p, materiales }: Configuracion): Plano {
  const porMaterial = new Map<string, { mueble: string; pieza: Pieza }[]>();
  let aMedida = 0;
  for (const { nombre, piezas } of muebles) {
    for (const pieza of piezas) {
      if (!materiales.find((m) => m.id === pieza.materialId)?.plancha) {
        aMedida += pieza.cantidad;
        continue;
      }
      const grupo = porMaterial.get(pieza.materialId) ?? [];
      grupo.push({ mueble: nombre, pieza });
      porMaterial.set(pieza.materialId, grupo);
    }
  }

  const grupos = [...porMaterial].map(([materialId, lista]): GrupoPlano => {
    const material = materiales.find((m) => m.id === materialId)!;
    const total = lista.reduce((suma, { pieza }) => suma + pieza.cantidad, 0);
    const base = { materialId, espesor: material.espesor };
    if (total > MAXIMO_PIEZAS) return { ...base, planchas: [], aprovechamiento: 0, demasiadas: true };

    const unidades = lista.flatMap(({ mueble, pieza }) => {
      const { corte, cantidad, veta, puedeGirar } = pieza;
      const [largo, ancho] = veta === 'ancho' && !puedeGirar ? [corte.ancho, corte.largo] : [corte.largo, corte.ancho];
      return Array.from({ length: cantidad }, (_, i): PorColocar => ({
        id: `${pieza.id}:${i + 1}`,
        nombre: cantidad > 1 ? `${pieza.nombre} ${i + 1}` : pieza.nombre,
        mueble, muebleId: pieza.muebleId, corte, largo, ancho, puedeGirar,
      }));
    });
    const util = areaUtil(material, p);
    const planchas = optimizar(unidades, { x: p.refilado, y: p.refilado, ...util }, p.disco, p.retazoMin);
    const areaPiezas = unidades.reduce((suma, u) => suma + area(u), 0);
    return { ...base, planchas, aprovechamiento: (areaPiezas / (area(material.plancha!) * planchas.length)) * 100, demasiadas: false };
  });
  return { grupos, aMedida };
}
