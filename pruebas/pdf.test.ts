import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, it } from 'vitest';
import { MUEBLES } from '../src/catalogo/muebles';
import { calcularPlano } from '../src/corte/optimizador';
import { calcularCotizacion, paraCliente } from '../src/costos/cotizacion';
import { pdfCliente } from '../src/exportar/pdf/cliente';
import { pdfTaller } from '../src/exportar/pdf/taller';
import { calcular } from '../src/motor';
import { cajasDePieza } from '../src/motor/posicion';
import { crearMueble, crearProyecto, type Proyecto } from '../src/proyecto';
import { caras, ordenIsometrico } from '../src/visor3d/isometrica';
import type { Configuracion, Mueble } from '../src/motor/tipos';
import { configuracion, mueble } from './ayudas';

async function leer(bytes: Uint8Array) {
  const pdf = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const hojas: string[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    hojas.push(items.map((i) => ('str' in i ? i.str : '')).join(' ').replace(/\s+/g, ' '));
  }
  return hojas;
}
function preparar(muebles: Mueble[], c: Configuracion = configuracion(), cambios: Partial<Proyecto['cotizacion']> = {}) {
  const base = crearProyecto('Casa Uno', muebles);
  const proyecto = { ...base, cotizacion: { ...base.cotizacion, ...cambios } };
  const calculados = muebles.map((m) => ({ mueble: m, resultado: calcular(m, c) }));
  const plano = calcularPlano(calculados.map((x) => ({ nombre: x.mueble.nombre, piezas: x.resultado.piezas })), c);
  const cotizacion = calcularCotizacion({ proyecto, muebles: calculados, plano, configuracion: c });
  return { proyecto, muebles: calculados, plano, configuracion: c, cotizacion, fecha: new Date(2027, 0, 5) };
}

describe('PDF de taller', () => {
  it('lleva piezas, plano, herrajes y advertencias, y ningún precio', async () => {
    const c = configuracion();
    c.materiales[0]!.precio = 12345;
    const hojas = await leer(await pdfTaller(preparar([crearMueble('ropero'), mueble({ nombre: 'Lavadero' })], c, { manoObra: 54321 })));
    const todo = hojas.join(' ');
    for (const texto of [
      'Casa Uno', 'Ropero', '1800 × 2400 × 600', '2293 × 443', 'Lavadero', '753 × 393', 'G 4 lados',
      'Hay que armarlo de pie', 'Plancha 1 de', '2440 × 2150', 'Bisagra', 'Corredera', 'Canto grueso',
      `Hoja 1 de ${hojas.length}`,
    ]) expect(todo, texto).toContain(texto);
    expect(todo).not.toMatch(/S\/|12,?345|54,?321|margen|costo/i);
  });
  it('en el plano, cada pieza lleva su nombre y la letra de su mueble, también las angostas', async () => {
    const datos = preparar([crearMueble('ropero'), mueble({ nombre: 'Lavadero', cantidad: 2 })]);
    const todo = (await leer(await pdfTaller(datos))).join(' ');
    expect(todo).toContain('A. Ropero');
    expect(todo).toContain('B. Lavadero');
    const puestas = datos.plano.grupos.flatMap((g) => g.planchas.flatMap((p) => p.piezas));
    expect(puestas.length).toBe(32 + 20);
    for (const p of puestas) expect(todo, p.nombre).toContain(`${p.mueble === 'Lavadero' ? 'B' : 'A'} ${p.nombre}`);
  });
  it('cabe cualquier mueble, también uno solo de madera', async () => {
    for (const { tipo } of MUEBLES) expect((await leer(await pdfTaller(preparar([crearMueble(tipo)])))).length).toBeGreaterThan(0);
  });
  it('un proyecto grande pasa a varias hojas sin perder piezas', async () => {
    const muebles = Array.from({ length: 12 }, (_, i) => ({ ...crearMueble('comoda'), nombre: `Cómoda ${i + 1}` }));
    const todo = (await leer(await pdfTaller(preparar(muebles)))).join(' ');
    for (let i = 1; i <= 12; i++) expect(todo).toContain(`Cómoda ${i}`);
  });
});

describe('PDF de cotización', () => {
  it('muestra lo que ve el cliente y nunca costos ni margen', async () => {
    const c = configuracion();
    c.taller = { nombre: 'Taller Uno', contacto: '999 000 000' };
    const datos = preparar([mueble({ nombre: 'Lavadero' })], c, { manoObra: 435.15, cliente: 'Ana Ñato', numero: '7', notas: 'Incluye instalación.' });
    const todo = (await leer(await pdfCliente(paraCliente(datos)))).join(' ');
    for (const texto of ['Taller Uno', '999 000 000', 'Ana Ñato', '05/01/2027', 'Lavadero', '800 × 900 × 600 mm', 'Melamina MDP Blanco 18 mm', 'S/ 733.54', 'Por acordar', '15 días', 'Incluye instalación.'])
      expect(todo, texto).toContain(texto);
    expect(todo).not.toMatch(/435\.15|186\.5|margen|utilidad|costo|mano de obra/i);
  });
  it('no falla con emojis, textos largos ni saltos de línea', async () => {
    const datos = preparar([mueble({ nombre: '🪑 Mueble 你好' })], configuracion(), { cliente: 'x'.repeat(400), notas: `Uno\nDos\t${'palabra '.repeat(900)}` });
    const hojas = await leer(await pdfCliente(paraCliente(datos)));
    expect(hojas.length).toBeGreaterThan(1);
    expect(hojas.join(' ')).toContain('Mueble');
  });
});

describe('despiece isométrico', () => {
  it('dibuja cada caja después de las que tiene detrás', () => {
    for (const { tipo } of MUEBLES) {
      const cajas = calcular(crearMueble(tipo), configuracion()).piezas.flatMap(cajasDePieza);
      const orden = ordenIsometrico(cajas);
      expect(orden.toSorted((a, b) => a - b)).toEqual(cajas.map((_, i) => i));
      const puesto = new Map(orden.map((i, n) => [i, n]));
      for (let i = 0; i < cajas.length; i++)
        for (let j = 0; j < cajas.length; j++) {
          const [a, b] = [cajas[i]!, cajas[j]!];
          const ejes = ['x', 'y', 'z'] as const;
          // «a» está entera por detrás de «b» en un eje y no por delante en otro.
          const detras = ejes.some((e) => a.min[e] + a.tamano[e] <= b.min[e] + 0.01);
          const delante = ejes.some((e) => b.min[e] + b.tamano[e] <= a.min[e] + 0.01);
          if (detras && !delante) expect(puesto.get(i)!, `${tipo} ${i} ${j}`).toBeLessThan(puesto.get(j)!);
        }
    }
  });
  it('cada caja muestra frente, costado y cara superior', () => {
    expect(caras({ min: { x: 0, y: 0, z: 0 }, tamano: { x: 2, y: 3, z: 4 } })).toHaveLength(3);
  });
});
