import { describe, expect, it } from 'vitest';
import { fichaDe } from '../src/catalogo/muebles';
import { calcularPlano } from '../src/corte/optimizador';
import { calcularCotizacion, paraCliente, textoParaCopiar } from '../src/costos/cotizacion';
import { herrajesDelProyecto } from '../src/costos/herrajes';
import { calcular } from '../src/motor';
import { crearMueble, crearProyecto, type Proyecto } from '../src/proyecto';
import type { Configuracion, Mueble } from '../src/motor/tipos';
import { configuracion, mueble } from './ayudas';

/** Precios inventados del ejemplo de la sección 8. */
function conPrecios(): Configuracion {
  const c = configuracion();
  c.materiales.find((m) => m.id === 'mdp-blanco-18')!.precio = 200;
  c.materiales.find((m) => m.id === 'mdf-blanco-3')!.precio = 30;
  c.precios = { 'canto-grueso': 3, 'canto-delgado': 1, bisagra: 5, pata: 3, 'soporte-repisa': 0.5 };
  return c;
}
function cotizar(muebles: Mueble[], c: Configuracion, cambios: Partial<Proyecto['cotizacion']> = {}, herrajes: Proyecto['herrajes'] = {}) {
  const base = crearProyecto('Casa', muebles);
  const proyecto: Proyecto = { ...base, herrajes, cotizacion: { ...base.cotizacion, ...cambios } };
  const calculados = muebles.map((m) => ({ mueble: m, resultado: calcular(m, c) }));
  const plano = calcularPlano(calculados.map(({ mueble: m, resultado }) => ({ nombre: m.nombre, piezas: resultado.piezas })), c);
  return { proyecto, calculados, cotizacion: calcularCotizacion({ proyecto, muebles: calculados, plano, configuracion: c }) };
}
const centimos = (n: number) => n.toFixed(2);

describe('ejemplo de la sección 8', () => {
  const { cotizacion: q } = cotizar([mueble()], conPrecios(), { manoObra: 150 });
  const importe = (clave: string) => centimos(q.conceptos.find((x) => x.clave === clave)!.importe);

  it('cada línea da el importe del documento', () => {
    expect(importe('material-mdp-blanco-18')).toBe('200.00');
    expect(importe('material-mdf-blanco-3')).toBe('30.00');
    expect(importe('canto-grueso')).toBe('15.25');
    expect(importe('canto-delgado')).toBe('5.91');
    expect(importe('bisagra')).toBe('20.00');
    expect(importe('pata')).toBe('12.00');
    expect(importe('soporte-repisa')).toBe('2.00');
    expect(importe('mano-obra')).toBe('150.00');
  });
  it('costo 435.15, subtotal 621.65, impuesto 111.90 y total 733.54', () => {
    expect([q.costo, q.subtotal, q.impuesto, q.total].map(centimos)).toEqual(['435.15', '621.65', '111.90', '733.54']);
    expect(q.utilidad).toBeCloseTo(q.subtotal - q.costo, 8);
  });
  it('dice qué precios faltan, sin contar los importes opcionales', () => {
    expect(q.sinPrecio).toEqual(['Jalador', 'Tornillo de armado']);
  });
});

describe('reglas de costo', () => {
  it('con margen de 30 %, un costo de 100 se vende a 142.86', () => {
    const { cotizacion } = cotizar([], configuracion(), { manoObra: 100 });
    expect(centimos(cotizacion.subtotal)).toBe('142.86');
  });
  it('suma corte, mano de obra y otros', () => {
    expect(cotizar([], configuracion(), { corte: 10, manoObra: 20, otros: 30 }).cotizacion.costo).toBe(60);
  });
  it('por área usada cobra la fracción de plancha con merma', () => {
    const { cotizacion, calculados } = cotizar([mueble()], conPrecios(), { ajustes: { cobro: 'area', merma: 15 } });
    const m2 = calculados[0]!.resultado.piezas.filter((p) => p.materialId === 'mdp-blanco-18')
      .reduce((s, p) => s + (p.cantidad * p.corte.largo * p.corte.ancho) / 1e6, 0);
    const linea = cotizacion.conceptos.find((c) => c.clave === 'material-mdp-blanco-18')!;
    expect(linea.importe).toBeCloseTo(((m2 * 1.15) / (2.44 * 2.15)) * 200, 6);
    expect(linea.precio).toBe(200);
  });
  it('la madera maciza se cobra por pie tablar con merma', () => {
    const c = configuracion();
    c.materiales.find((m) => m.id === 'pino-25')!.precio = 8;
    const linea = cotizar([crearMueble('mesa')], c).cotizacion.conceptos.find((x) => x.clave === 'material-pino-25')!;
    // Tapa 1600×900×25, 4 patas de 725×70×70 y faldones de 100×20: 2 de 1400 y 2 de 700.
    const mm3 = 1600 * 900 * 25 + 4 * 725 * 70 * 70 + 2 * (1400 + 700) * 100 * 20;
    expect(linea.cantidad).toBeCloseTo((mm3 / 2359737.216) * 1.15, 6);
    expect(linea.importe).toBeCloseTo(linea.cantidad * 8, 6);
  });
  it('el tubo se cobra por metro y cada largo de corredera tiene su precio', () => {
    const c = configuracion();
    c.precios = { tubo: 10, 'corredera-500': 28, 'corredera-400': 99 };
    const { conceptos } = cotizar([crearMueble('ropero')], c).cotizacion;
    expect(conceptos.find((x) => x.clave === 'tubo-869')!.importe).toBeCloseTo(8.69, 6);
    expect(conceptos.find((x) => x.clave === 'corredera-500')!.importe).toBe(84);
  });
  it('usa las cantidades de herrajes cambiadas a mano', () => {
    const { proyecto, calculados, cotizacion } = cotizar([mueble()], conPrecios(), {}, { bisagra: 6 });
    expect(herrajesDelProyecto(proyecto, calculados).find((h) => h.id === 'bisagra')).toMatchObject({ cantidad: 6, sugerida: 4 });
    expect(cotizacion.conceptos.find((x) => x.clave === 'bisagra')!.importe).toBe(30);
  });
  it('un precio del proyecto gana al de Configuración', () => {
    const { conceptos } = cotizar([mueble()], conPrecios(), { precios: { 'material-mdp-blanco-18': 250 } }).cotizacion;
    expect(conceptos.find((x) => x.clave === 'material-mdp-blanco-18')).toMatchObject({ precio: 250, precioBase: 200 });
  });
  it('los ajustes del proyecto ganan a los de Configuración', () => {
    const { cotizacion } = cotizar([], configuracion(), { manoObra: 100, ajustes: { margen: 0, impuesto: 0, moneda: '$' } });
    expect(cotizacion.total).toBe(100);
    expect(cotizacion.comercial.moneda).toBe('$');
  });
});

describe('lo que ve el cliente', () => {
  const c = conPrecios();
  c.taller = { nombre: 'Taller Uno', contacto: '999 000 000' };
  const ropero = { ...crearMueble('ropero'), cantidad: 2 };
  const { proyecto, calculados, cotizacion } = cotizar([mueble({ nombre: 'Lavadero' }), ropero], c, {
    manoObra: 150, cliente: 'Ana', numero: '2027-001', notas: 'Incluye instalación.',
  });
  const vista = paraCliente({ proyecto, muebles: calculados, cotizacion, configuracion: c, fecha: new Date(2027, 0, 5) });

  it('lleva descripción, medidas, material, total, plazo y vigencia', () => {
    expect(vista).toMatchObject({
      taller: { nombre: 'Taller Uno' }, cliente: 'Ana', numero: '2027-001', fecha: '05/01/2027', plazo: 'Por acordar', vigencia: '15 días',
      tasa: 18, total: cotizacion.total,
    });
    expect(vista.muebles[0]).toEqual({
      nombre: 'Lavadero', cantidad: 1, descripcion: 'Mueble bajo de cocina con 2 puertas y 1 repisa.',
      medidas: '800 × 900 × 600 mm', material: 'Melamina MDP Blanco 18 mm',
    });
    expect(vista.muebles[1]).toMatchObject({
      cantidad: 2, descripcion: 'Ropero de 4 puertas batientes con 2 repisas, 3 cajones interiores y 1 tubo de colgar.',
    });
  });
  it('no contiene costos, utilidad, margen ni precios unitarios', () => {
    const texto = JSON.stringify(vista);
    expect(texto).not.toMatch(/costo|utilidad|margen|precio/i);
    expect(texto).not.toContain(String(cotizacion.costo));
    expect(texto).not.toContain(String(cotizacion.utilidad));
  });
  it('el texto para copiar tampoco', () => {
    const texto = textoParaCopiar(vista);
    expect(texto).toContain('*Total: S/ ');
    expect(texto).toContain('Lavadero');
    expect(texto).not.toMatch(/costo|utilidad|margen/i);
  });
  it.each([
    ['alto', {}, 'Mueble alto de cocina con 2 puertas y 1 repisa.'],
    ['bajo', { frente: 'cajones', cajones: 1 }, 'Mueble bajo de cocina con 1 cajón.'],
    ['bajo', { puertas: 0, repisas: 0 }, 'Mueble bajo de cocina.'],
    ['ropero', { sistema: 'corredizas', puertas: 2, repisas: 0, cajones: 0, tubos: 2 }, 'Ropero de 2 puertas corredizas con 2 tubos de colgar.'],
    ['ropero', { sistema: 'abierto', repisas: 3, cajones: 0, tubos: 0 }, 'Ropero abierto con 3 repisas.'],
    ['estante', { modulos: 2, repisas: 4 }, 'Estante con 8 repisas.'],
    ['comoda', { columnas: 2, cajones: 4 }, 'Cómoda con 8 cajones.'],
    ['escritorio', { cajones: 3 }, 'Escritorio con 3 cajones.'],
    ['escritorio', { cajonera: false }, 'Escritorio.'],
    ['mesa', {}, 'Mesa de madera maciza.'],
  ] as const)('describe %s %j', (tipo, opciones, esperado) => {
    const m: Mueble = { ...crearMueble(tipo), opciones: { ...fichaDe(tipo).opciones, ...opciones } };
    const r = cotizar([m], c);
    expect(paraCliente({ proyecto: r.proyecto, muebles: r.calculados, cotizacion: r.cotizacion, configuracion: c, fecha: new Date() }).muebles[0]!.descripcion).toBe(esperado);
  });
  it('nombra el material de los frentes si es otro', () => {
    const r = cotizar([mueble({ materiales: { frente: 'mdp-roble-18' } })], c);
    const v = paraCliente({ proyecto: r.proyecto, muebles: r.calculados, cotizacion: r.cotizacion, configuracion: c, fecha: new Date() });
    expect(v.muebles[0]!.material).toBe('Melamina MDP Blanco 18 mm; frentes de Melamina MDP Roble 18 mm');
  });
});
