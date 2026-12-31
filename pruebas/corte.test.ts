import { describe, expect, it } from 'vitest';
import { fichaDe } from '../src/catalogo/muebles';
import { calcularPlano, MAXIMO_PIEZAS, type GrupoPlano, type Rectangulo } from '../src/corte/optimizador';
import { generarCsv } from '../src/exportar/csv';
import { calcular } from '../src/motor';
import type { Configuracion, Mueble, Pieza } from '../src/motor/tipos';
import { configuracion, errores, mueble } from './ayudas';

const conf = configuracion();
const planoDe = (muebles: Mueble[], c: Configuracion = conf) =>
  calcularPlano(muebles.map((m) => ({ nombre: m.nombre, piezas: calcular(m, c).piezas })), c);
const deTipo = (tipo: Mueble['tipo'], cambios: Partial<Mueble> = {}): Mueble => {
  const { medidas, opciones, materiales } = fichaDe(tipo);
  return { ...mueble(), id: tipo, tipo, medidas, opciones, materiales, ...cambios };
};

const area = (rs: Rectangulo[]) => rs.reduce((s, r) => s + r.largo * r.ancho, 0);
const EPS = 1e-6;

/** Comprueba las cinco propiedades de la sección 11 sobre un grupo. */
function comprobar(g: GrupoPlano, piezas: Pieza[], c: Configuracion) {
  const { refilado: r, disco } = c.parametros;
  const material = c.materiales.find((m) => m.id === g.materialId)!;
  const util = { largo: material.plancha!.largo - 2 * r, ancho: material.plancha!.ancho - 2 * r };

  for (const { piezas: puestas, retazos, cortes } of g.planchas) {
    const todos = [...puestas, ...retazos, ...cortes];
    for (const x of todos) {
      // Nada sale del área útil.
      expect(x.x).toBeGreaterThanOrEqual(r - EPS);
      expect(x.y).toBeGreaterThanOrEqual(r - EPS);
      expect(x.x + x.largo).toBeLessThanOrEqual(r + util.largo + EPS);
      expect(x.y + x.ancho).toBeLessThanOrEqual(r + util.ancho + EPS);
    }
    for (let i = 0; i < todos.length; i++)
      for (let j = i + 1; j < todos.length; j++) {
        const [a, b] = [todos[i]!, todos[j]!];
        const dx = Math.max(a.x, b.x) - Math.min(a.x + a.largo, b.x + b.largo);
        const dy = Math.max(a.y, b.y) - Math.min(a.y + a.ancho, b.y + b.ancho);
        // Nada se superpone; entre dos piezas hay al menos el espesor del disco.
        const minimo = j < puestas.length ? disco : 0;
        expect(Math.max(dx, dy)).toBeGreaterThanOrEqual(minimo - EPS);
      }
    // Piezas, retazos y cortes cubren exactamente el área útil.
    expect(area(todos)).toBeCloseTo(util.largo * util.ancho, 2);
  }

  // Están todas las piezas, sin faltantes ni repetidas.
  const puestas = g.planchas.flatMap((p) => p.piezas);
  const esperadas = piezas.filter((p) => p.materialId === g.materialId).flatMap((p) => Array<string>(p.cantidad).fill(`${p.corte.largo}×${p.corte.ancho}`));
  expect(puestas.map((p) => `${p.corte.largo}×${p.corte.ancho}`).toSorted()).toEqual(esperadas.toSorted());
  expect(new Set(puestas.map((p) => p.id)).size).toBe(puestas.length);
  for (const p of puestas) {
    if (material.conVeta) expect(p.girada).toBe(false);
    expect([p.largo, p.ancho]).toEqual(p.girada ? [p.corte.ancho, p.corte.largo] : [p.corte.largo, p.corte.ancho]);
  }
}

describe('pruebas completas', () => {
  it('mueble bajo: 1 plancha de 18 mm', () => {
    const [cuerpo] = planoDe([mueble()]).grupos;
    expect(cuerpo).toMatchObject({ materialId: 'mdp-blanco-18', espesor: 18 });
    expect(cuerpo!.planchas).toHaveLength(1);
  });
  it('ropero: 3 planchas de 18 mm con aprovechamiento de 81.8 %, y 3 de fondo', () => {
    const [cuerpo, fondo] = planoDe([deTipo('ropero')]).grupos;
    expect(cuerpo!.planchas).toHaveLength(3);
    expect(cuerpo!.aprovechamiento.toFixed(1)).toBe('81.8');
    expect(fondo).toMatchObject({ materialId: 'mdf-blanco-3', espesor: 3 });
    expect(fondo!.planchas).toHaveLength(3);
  });
  it('ropero con veta: también 3 planchas, sin girar ninguna pieza', () => {
    const m = deTipo('ropero', { materiales: { cuerpo: 'mdp-roble-18', frente: 'mdp-roble-18', fondo: 'mdf-blanco-3' } });
    const [cuerpo] = planoDe([m]).grupos;
    expect(cuerpo!.planchas).toHaveLength(3);
    expect(cuerpo!.planchas.flatMap((p) => p.piezas).every((p) => !p.girada)).toBe(true);
  });
});

describe('propiedades del plano', () => {
  const casos: [string, Mueble[]][] = [
    ['bajo', [mueble()]],
    ['ropero', [deTipo('ropero')]],
    ['ropero con veta', [deTipo('ropero', { materiales: { cuerpo: 'mdp-roble-18', frente: 'mdp-roble-18', fondo: 'triplay-fondo-4' } })]],
    ['proyecto mezclado', [mueble({ cantidad: 3 }), deTipo('ropero'), deTipo('comoda'), deTipo('escritorio', { cantidad: 2 }), deTipo('estante')]],
  ];
  it.each(casos)('%s', (_, muebles) => {
    const { grupos } = planoDe(muebles);
    const piezas = muebles.flatMap((m) => calcular(m, conf).piezas);
    expect(grupos.length).toBeGreaterThan(0);
    for (const g of grupos) comprobar(g, piezas, conf);
  });

  it('200 listas al azar, con y sin veta y con distintos discos', () => {
    let semilla = 7;
    const azar = (hasta: number) => {
      semilla = (semilla * 48271) % 2147483647;
      return semilla % hasta;
    };
    const base = calcular(mueble(), conf).piezas[0]!;
    for (let i = 0; i < 200; i++) {
      const veta = i % 2 === 0;
      const c = configuracion({ disco: [0, 3.2, 4, 5][i % 4]!, refilado: [0, 10, 12.5][i % 3]! });
      const piezas: Pieza[] = Array.from({ length: 1 + azar(12) }, (_, n) => {
        const largo = (300 + azar(20000)) / 10;
        const ancho = (300 + azar(20000)) / 10;
        return { ...base, id: `p${n}`, nombre: `P${n}`, cantidad: 1 + azar(4), materialId: veta ? 'mdp-roble-18' : 'mdp-blanco-18', puedeGirar: !veta, corte: { largo, ancho } };
      });
      const [g] = calcularPlano([{ nombre: 'azar', piezas }], c).grupos;
      comprobar(g!, piezas, c);
    }
  });
});

describe('retazos, tamaño y casos límite', () => {
  it('solo cuenta como útiles los retazos desde 300 × 300', () => {
    const { grupos } = planoDe([mueble()]);
    for (const p of grupos.flatMap((g) => g.planchas))
      for (const r of p.retazos) expect(r.util).toBe(r.largo >= 300 && r.ancho >= 300);
    expect(grupos[0]!.planchas[0]!.retazos.some((r) => r.util)).toBe(true);
  });
  it('una pieza del tamaño del área útil ocupa la plancha entera', () => {
    const pieza = { ...calcular(mueble(), conf).piezas[0]!, cantidad: 2, corte: { largo: 2420, ancho: 2130 } };
    const [g] = calcularPlano([{ nombre: 'x', piezas: [pieza] }], conf).grupos;
    expect(g!.planchas).toHaveLength(2);
    expect(g!.planchas[0]!.retazos).toEqual([]);
  });
  it('separa los grupos por material', () => {
    const m = mueble({ materiales: { frente: 'mdp-roble-18' } });
    expect(planoDe([m]).grupos.map((g) => g.materialId).toSorted()).toEqual(['mdf-blanco-3', 'mdp-blanco-18', 'mdp-roble-18']);
  });
  it('la madera maciza queda fuera y se informa', () => {
    expect(planoDe([deTipo('mesa')])).toEqual({ grupos: [], aMedida: 9 });
  });
  it('sin piezas no hay planchas', () => expect(planoDe([])).toEqual({ grupos: [], aMedida: 0 }));
  it('un pedido enorme no se calcula, pero se informa', () => {
    const [g] = planoDe([mueble({ cantidad: 1000 })]).grupos;
    expect(g).toMatchObject({ planchas: [], demasiadas: true });
  });
  it('el pedido más grande permitido se calcula en un tiempo razonable', () => {
    const base = calcular(mueble(), conf).piezas[0]!;
    const piezas = Array.from({ length: 30 }, (_, i) => ({ ...base, id: `p${i}`, cantidad: MAXIMO_PIEZAS / 30, corte: { largo: 200 + 31 * i, ancho: 120 + 13 * i } }));
    const inicio = performance.now();
    const [g] = calcularPlano([{ nombre: 'x', piezas }], conf).grupos;
    expect(g!.demasiadas).toBe(false);
    expect(performance.now() - inicio).toBeLessThan(4000);
  });
  it('numera las unidades y conserva el nombre del mueble', () => {
    const puestas = planoDe([mueble()]).grupos[0]!.planchas.flatMap((p) => p.piezas);
    expect(puestas.map((p) => p.nombre)).toEqual(expect.arrayContaining(['Lateral 1', 'Lateral 2', 'Piso', 'Puerta 1', 'Puerta 2']));
    expect(puestas[0]!.mueble).toBe('Prueba');
  });
});

describe('veta de los frentes de cajón', () => {
  const con = (vetaCajones: 'horizontal' | 'vertical', frente = 'mdp-roble-18', largo = 800) =>
    mueble({ medidas: [largo, 900, 600], materiales: { frente }, opciones: { frente: 'cajones', cajones: 3, vetaCajones } });
  const frentes = (m: Mueble) => planoDe([m]).grupos.find((g) => g.materialId === m.materiales.frente)!.planchas.flatMap((p) => p.piezas);

  it('horizontal: el largo del frente sigue el largo de la plancha', () => {
    expect(frentes(con('horizontal')).map((p) => [p.largo, p.ancho])).toEqual(Array(3).fill([793, 246.3]));
  });
  it('vertical: el alto del frente sigue el largo de la plancha', () => {
    expect(frentes(con('vertical')).map((p) => [p.largo, p.ancho])).toEqual(Array(3).fill([246.3, 793]));
  });
  it('no cambia las medidas de la pieza y el CSV dice hacia dónde corre', () => {
    const csv = (m: Mueble) => generarCsv([{ mueble: m, piezas: calcular(m, conf).piezas }], conf);
    expect(csv(con('horizontal'))).toContain('Frente de cajón,3,793,246.3,18,Melamina MDP Roble,A lo largo');
    expect(csv(con('vertical'))).toContain('Frente de cajón,3,793,246.3,18,Melamina MDP Roble,A lo ancho');
  });
  it('en vertical, un frente más largo que el ancho de la plancha no cabe', () => {
    // Triplay: 1200 mm útiles de ancho.
    expect(errores(calcular(con('horizontal', 'triplay-18', 1300), conf))).toEqual([]);
    expect(errores(calcular(con('vertical', 'triplay-18', 1300), conf))).toEqual(['pieza-no-cabe']);
  });
});
