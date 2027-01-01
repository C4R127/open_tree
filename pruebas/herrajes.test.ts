import { describe, expect, it } from 'vitest';
import { fichaDe } from '../src/catalogo/muebles';
import { generarCsvCompra } from '../src/exportar/csv';
import { calcular } from '../src/motor';
import { metrosDeCanto } from '../src/motor/cantos';
import { bisagrasDePuerta, sumarHerrajes } from '../src/motor/herrajes';
import type { Configuracion, Mueble, Opciones, TipoMueble } from '../src/motor/tipos';
import { configuracion, mueble } from './ayudas';

const conf = configuracion();
const armar = (tipo: TipoMueble, medidas: [number, number, number], opciones: Partial<Opciones> = {}, resto: Partial<Pick<Mueble, 'cantidad'>> = {}) =>
  mueble({ tipo, medidas, ...resto, opciones: { ...fichaDe(tipo).opciones, ...opciones }, materiales: fichaDe(tipo).materiales });

const cuenta = (m: Mueble, c: Configuracion = conf) =>
  Object.fromEntries(calcular(m, c).herrajes.map((h) => [h.id, h.cantidad]));
const cantos = (m: Mueble, c: Configuracion = conf) => metrosDeCanto(calcular(m, c).piezas, c);

const ROPERO = armar('ropero', [1800, 2400, 600], { modulos: 2, puertas: 4, repisas: 2, cajones: 3, tubos: 1 });
const BAJO = armar('bajo', [800, 900, 600]);

describe('metros de canto', () => {
  it('prueba completa 1: 4.62 m de grueso y 5.37 m de delgado, más 10 %', () => {
    const [grueso, delgado] = cantos(BAJO);
    expect(grueso).toMatchObject({ canto: 'grueso', color: 'Blanco', espesor: 2 });
    expect(grueso!.netos).toBeCloseTo(4.616, 3);
    expect(grueso!.compra).toBeCloseTo(5.0776, 4);
    expect(delgado).toMatchObject({ canto: 'delgado', color: 'Blanco', espesor: 0.45 });
    expect(delgado!.netos).toBeCloseTo(5.374, 3);
    expect(delgado!.compra).toBeCloseTo(5.9114, 4);
  });
  it('prueba completa 2: 28.23 m y 20.20 m netos; se compran 31.06 m y 22.22 m', () => {
    const [grueso, delgado] = cantos(ROPERO);
    expect([grueso!.netos, delgado!.netos].map((x) => x.toFixed(2))).toEqual(['28.23', '20.20']);
    expect([grueso!.compra, delgado!.compra].map((x) => x.toFixed(2))).toEqual(['31.06', '22.22']);
  });
  it('separa por color', () => {
    const m = { ...BAJO, materiales: { ...BAJO.materiales, frente: 'mdp-roble-18' } };
    expect(cantos(m).map((c) => [c.canto, c.color])).toEqual([['grueso', 'Roble'], ['delgado', 'Blanco']]);
  });
  it('en modo «todos» los lados libres reciben canto delgado, salvo en los fondos, y el corte no cambia', () => {
    const m = { ...BAJO, opciones: { ...BAJO.opciones, cantos: 'todos' as const } };
    const r = calcular(m, conf);
    for (const p of r.piezas) {
      const esperado = p.nombre === 'Fondo' ? 'ninguno' : p.nombre === 'Puerta' ? 'grueso' : 'delgado';
      expect(Object.values(p.cantos), p.nombre).toEqual(Array(4).fill(esperado));
    }
    expect(r.piezas.map((p) => p.corte)).toEqual(calcular(BAJO, conf).piezas.map((p) => p.corte));
    // 2 × (2×760 + 2×577) + (2×764 + 2×577) + 2 × (2×764 + 2×100) + (2×762 + 2×557) + (2×800 + 2×98)
    expect(cantos(m)[1]!.netos).toBeCloseTo(15.92, 2);
  });
  it('en modo «todos» el fondo de los cajones tampoco lleva canto', () => {
    const r = calcular({ ...ROPERO, opciones: { ...ROPERO.opciones, cantos: 'todos' } }, conf);
    expect(Object.values(r.piezas.find((p) => p.nombre === 'Fondo de cajón')!.cantos)).toEqual(Array(4).fill('ninguno'));
  });
  it('sin cantos no hay nada que comprar', () => {
    expect(cantos(armar('mesa', [1600, 750, 900]))).toEqual([]);
  });
});

describe('bisagras por puerta', () => {
  // 1000 × 1000 mm × 18 mm × densidad: el peso se elige con la densidad.
  const por = (alto: number, peso: number | null) =>
    bisagrasDePuerta({ largo: alto, ancho: 400, espesor: 18 }, peso === null ? null : (peso * 1e9) / (alto * 400 * 18), conf.parametros).total;
  it.each([[900, 2], [900.1, 3], [1600, 3], [1601, 4], [2000, 4], [2001, 5], [2400, 5], [2500, 5]])('alto %d → %d', (alto, n) =>
    expect(por(alto, 1)).toBe(n));
  it.each([[8.9, 2], [9.1, 3], [12.9, 3], [13.1, 4], [16.9, 4], [17.1, 5], [21.9, 5], [30, 5]])('peso %d kg → %d', (peso, n) =>
    expect(por(800, peso)).toBe(n));
  it('usa el mayor de los dos y, sin densidad, solo el alto', () => {
    expect(por(2300, 5)).toBe(5);
    expect(por(700, 20)).toBe(5);
    expect(por(1500, null)).toBe(3);
  });
  it('explica el cálculo de la puerta del ropero', () => {
    const b = bisagrasDePuerta({ largo: 2297, ancho: 447, espesor: 18 }, 550, conf.parametros);
    expect(b).toMatchObject({ porAlto: 5, porPeso: 3, total: 5 });
    expect(b.peso).toBeCloseTo(10.16, 2);
  });
});

describe('herrajes', () => {
  it('mueble bajo: 4 bisagras, 4 patas y 4 soportes', () => {
    // Uniones: piso (2) y dos amarres (4).
    expect(cuenta(BAJO)).toEqual({ bisagra: 4, jalador: 2, pata: 4, 'soporte-repisa': 4, tornillo: 18 });
  });
  it('seis patas si pasa de 900 mm', () => {
    expect(cuenta(armar('bajo', [900, 900, 600])).pata).toBe(4);
    expect(cuenta(armar('bajo', [901, 900, 600])).pata).toBe(6);
  });
  it('ropero: 20 bisagras, 3 pares de correderas de 500 y un tubo de 869', () => {
    // Jaladores: 4 puertas y 3 frentes de 867 mm, que llevan 2. Uniones: piso y techo con
    // 2 laterales (4) y con el divisor (2), y zócalo (2).
    expect(cuenta(ROPERO)).toEqual({
      bisagra: 20, 'corredera-500': 3, jalador: 10, 'soporte-repisa': 8, 'tubo-869': 1, 'soporte-tubo': 2, tornillo: 24,
    });
  });
  it('ropero corredizo: un kit y ninguna bisagra', () => {
    const r = calcular({ ...ROPERO, opciones: { ...ROPERO.opciones, sistema: 'corredizas', puertas: 2 } }, conf);
    const kit = r.herrajes.find((h) => h.id.startsWith('kit-corredizo'));
    expect(kit).toMatchObject({ cantidad: 1, nombre: 'Kit corredizo', detalle: 'Largo 1800 mm, 2 hojas' });
    expect(r.herrajes.some((h) => h.id === 'bisagra')).toBe(false);
  });
  it('mueble alto: dos soportes de colgar', () => {
    expect(cuenta(armar('alto', [800, 700, 320]))).toEqual({
      bisagra: 4, jalador: 2, 'soporte-repisa': 4, 'soporte-colgar': 2, tornillo: 18,
    });
  });
  it.each([
    ['estante', [900, 1800, 300], { repisas: 4 }, { 'soporte-repisa': 16, tornillo: 18 }],
    ['comoda', [1000, 900, 450], { cajones: 4 }, { 'corredera-400': 4, jalador: 8, tornillo: 18 }],
    ['comoda', [1000, 900, 450], { cajones: 4, columnas: 2 }, { 'corredera-400': 8, jalador: 8, tornillo: 24 }],
    ['escritorio', [1200, 750, 600], { cajones: 3 }, { 'corredera-500': 3, jalador: 3, tornillo: 27 }],
    ['escritorio', [1200, 750, 600], { cajonera: false }, { tornillo: 12 }],
    ['mesa', [1600, 750, 900], {}, {}],
  ] as [TipoMueble, [number, number, number], Partial<Opciones>, object][])('%s %j %j', (tipo, medidas, opciones, esperado) =>
    expect(cuenta(armar(tipo, medidas, opciones))).toEqual(esperado));
  it('multiplica por la cantidad de muebles', () => {
    const r = cuenta({ ...ROPERO, cantidad: 2 });
    expect(r).toMatchObject({ bisagra: 40, 'corredera-500': 6, 'tubo-869': 2, 'soporte-tubo': 4, tornillo: 48 });
  });
  it('las cantidades por unidad se editan en Configuración', () => {
    expect(cuenta(BAJO, configuracion({ tornillosPorUnion: 2, soportesPorRepisa: 5 }))).toMatchObject({ tornillo: 12, 'soporte-repisa': 5 });
  });
  it('un mueble con errores no pide herrajes', () => {
    expect(calcular(armar('bajo', [0, 900, 600]), conf).herrajes).toEqual([]);
  });
  it('suma los muebles del proyecto juntando los iguales', () => {
    const total = sumarHerrajes([BAJO, ROPERO].map((m) => calcular(m, conf).herrajes));
    expect(total.find((h) => h.id === 'bisagra')?.cantidad).toBe(24);
    expect(new Set(total.map((h) => h.id)).size).toBe(total.length);
  });
});

it('el CSV de compra lleva cantos y herrajes', () => {
  const csv = generarCsvCompra(cantos(BAJO), calcular(BAJO, conf).herrajes).split('\r\n');
  expect(csv[0]).toBe('\uFEFFConcepto,Detalle,Cantidad,Unidad');
  expect(csv).toContain('Canto grueso 2 mm,Blanco,5.08,m');
  expect(csv).toContain('Pata regulable,4 por mueble; 6 si pasa de 900 mm,4,u.');
});
