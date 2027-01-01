import { describe, expect, it } from 'vitest';
import { fichaDe, MUEBLES } from '../src/catalogo/muebles';
import { calcular } from '../src/motor';
import { cajasDePieza, type Caja } from '../src/motor/posicion';
import type { Medidas, Mueble, Opciones, TipoMueble } from '../src/motor/tipos';
import { configuracion, mueble } from './ayudas';

const conf = configuracion();
const armar = (tipo: TipoMueble, opciones: Partial<Opciones> = {}, medidas: Partial<Medidas> = {}, resto: Partial<Mueble> = {}): Mueble => {
  const ficha = fichaDe(tipo);
  return { ...mueble(), tipo, medidas: { ...ficha.medidas, ...medidas }, materiales: ficha.materiales, opciones: { ...ficha.opciones, ...opciones }, ...resto };
};
const EPS = 0.11; // Las divisiones se redondean a 0.1 mm.

const variantes: [string, Mueble][] = [
  ...MUEBLES.map(({ tipo }): [string, Mueble] => [tipo, armar(tipo)]),
  ['bajo con cajones', armar('bajo', { frente: 'cajones', cajones: 4 })],
  ['bajo de 3 puertas y 3 repisas', armar('bajo', { puertas: 3, repisas: 3 }, { largo: 1000 })],
  ['bajo abierto', armar('bajo', { puertas: 0 })],
  ['alto de 3 puertas', armar('alto', { puertas: 3, repisas: 2 }, { largo: 1100 })],
  ['ropero corredizo', armar('ropero', { sistema: 'corredizas', puertas: 3 })],
  ['ropero abierto de 3 módulos', armar('ropero', { sistema: 'abierto', modulos: 3, cajones: 5, repisas: 7 }, { largo: 2300 })],
  ['ropero con cajones en dos módulos', armar('ropero', { cajones: 14, repisas: 0 })],
  ['estante de 2 módulos', armar('estante', { modulos: 2 }, { largo: 1600 })],
  ['cómoda de 3 columnas', armar('comoda', { columnas: 3, cajones: 3 }, { largo: 1800 })],
  ['escritorio sin cajonera', armar('escritorio', { cajonera: false })],
  ['tableros de 15 mm', armar('bajo', { frente: 'cajones' }, {}, { materiales: { cuerpo: 'mdp-blanco-15', frente: 'mdp-blanco-15', fondo: 'mdf-blanco-3' } })],
  ['hueco', armar('ropero', {}, {}, { origen: 'hueco' })],
];

describe.each(variantes)('posiciones: %s', (_, m) => {
  const r = calcular(m, conf);
  const cajas = r.piezas.flatMap((p) => cajasDePieza(p).map((caja, i) => ({ nombre: `${p.nombre} ${i + 1}`, ...caja })));

  it('cada pieza de la lista está en el modelo, con su misma medida', () => {
    expect(r.piezas.length).toBeGreaterThan(0);
    for (const p of r.piezas) {
      const deEsta = cajasDePieza(p);
      expect(deEsta, p.nombre).toHaveLength(p.cantidad);
      for (const { tamano } of deEsta) {
        expect([tamano.x, tamano.y, tamano.z].toSorted((a, b) => a - b), p.nombre)
          .toEqual([p.final.largo, p.final.ancho, p.final.espesor].toSorted((a, b) => a - b));
      }
    }
  });

  it('nada se sale de las medidas del mueble', () => {
    const { largo, alto, ancho } = r.medidas;
    for (const { nombre, min, tamano } of cajas) {
      for (const [eje, maximo] of [['x', largo], ['y', alto], ['z', ancho]] as const) {
        expect(min[eje], `${nombre} ${eje}`).toBeGreaterThanOrEqual(-EPS);
        expect(min[eje] + tamano[eje], `${nombre} ${eje}`).toBeLessThanOrEqual(maximo + EPS);
      }
    }
  });

  it('ninguna pieza choca con otra', () => {
    const cruce = (a: Caja, b: Caja) =>
      Math.min(...(['x', 'y', 'z'] as const).map((e) => Math.min(a.min[e] + a.tamano[e], b.min[e] + b.tamano[e]) - Math.max(a.min[e], b.min[e])));
    // El listón del fondo cruza las repisas: en el taller se rebajan, y el aviso lo dice.
    const seRebaja = (a: string, b: string) => a.startsWith('Listón de unión') && b.startsWith('Repisa');
    for (let i = 0; i < cajas.length; i++)
      for (let j = i + 1; j < cajas.length; j++) {
        const [a, b] = [cajas[i]!.nombre, cajas[j]!.nombre];
        if (seRebaja(a, b) || seRebaja(b, a)) continue;
        expect(cruce(cajas[i]!, cajas[j]!), `${a} con ${b}`).toBeLessThanOrEqual(EPS);
      }
  });
});

it('dibuja un solo mueble aunque se pidan varios', () => {
  const [lateral] = calcular(armar('bajo', {}, {}, { cantidad: 3 }), conf).piezas;
  expect(lateral!.cantidad).toBe(6);
  expect(cajasDePieza(lateral!)).toHaveLength(2);
});

it('el listón del fondo queda donde se unen los paños', () => {
  const r = calcular(armar('ropero', { modulos: 1, puertas: 2, cajones: 0, repisas: 0 }), conf);
  const [liston] = cajasDePieza(r.piezas.find((p) => p.nombre === 'Listón de unión del fondo')!);
  expect(liston!.min.x + liston!.tamano.x / 2).toBeCloseTo(900, 1);
});
