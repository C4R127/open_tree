import { describe, expect, it } from 'vitest';
import { MUEBLES } from '../src/catalogo/muebles';
import { leerNumero } from '../src/interfaz/numero';
import { calcular } from '../src/motor';
import type { Material, Mueble, Parametros } from '../src/motor/tipos';
import { calcularPlano } from '../src/corte/optimizador';
import { calcularCotizacion } from '../src/costos/cotizacion';
import { cambiarTipo, completarConfiguracion, completarMueble, configuracionDelProyecto, crearMueble, crearProyecto, duplicarMueble } from '../src/proyecto';
import { configuracion, errores } from './ayudas';

describe('leerNumero', () => {
  it.each([
    ['1800', 1800],
    [' 1800.5 ', 1800.5],
    ['1800,5', 1800.5],
    ['-3', -3],
    ['0,45', 0.45],
    ['2.000', 2],
  ])('%s → %d', (texto, valor) => expect(leerNumero(texto)).toBe(valor));

  it.each(['', '  ', 'abc', '12mm', '1,2,3', '1e3', 'Infinity'])('«%s» no es un número', (texto) =>
    expect(leerNumero(texto)).toBeNaN());

  it('en medidas grandes, 1,800 y 1.800 son mil ochocientos', () => {
    expect(leerNumero('1,800', { miles: true })).toBe(1800);
    expect(leerNumero('1.800', { miles: true })).toBe(1800);
    expect(leerNumero('1,800.5', { miles: true })).toBe(1800.5);
    expect(leerNumero('800,5', { miles: true })).toBe(800.5);
  });
});

describe('muebles del proyecto', () => {
  it.each(MUEBLES.map((m) => m.tipo))('%s se calcula sin errores con sus valores iniciales', (tipo) => {
    const r = calcular(crearMueble(tipo), configuracion());
    expect(errores(r)).toEqual([]);
    expect(r.piezas.length).toBeGreaterThan(0);
  });
  it('al cambiar de tipo toma las medidas del nuevo si no se tocaron', () => {
    const m = cambiarTipo(crearMueble('bajo'), 'alto');
    expect(m).toMatchObject({ tipo: 'alto', nombre: 'Alto de cocina', medidas: { largo: 800, alto: 700, ancho: 320 } });
  });
  it('al cambiar de tipo conserva lo que escribió el usuario', () => {
    const editado = { ...crearMueble('bajo'), nombre: 'Lavadero', medidas: { largo: 950, alto: 900, ancho: 600 } };
    expect(cambiarTipo(editado, 'alto')).toMatchObject({ nombre: 'Lavadero', medidas: { largo: 950, alto: 900, ancho: 600 } });
  });
  it.each(MUEBLES.flatMap((a) => MUEBLES.map((b) => [a.tipo, b.tipo] as const)))('cambiar de %s a %s no deja errores', (a, b) => {
    expect(errores(calcular(cambiarTipo(crearMueble(a), b), configuracion()))).toEqual([]);
  });
  it('entre muebles de cocina conserva puertas y repisas', () => {
    const m = crearMueble('bajo');
    expect(cambiarTipo({ ...m, opciones: { ...m.opciones, puertas: 3 } }, 'alto').opciones.puertas).toBe(3);
  });
  it('un mueble guardado en una versión anterior recibe las opciones que le faltan', () => {
    const { modulos: _, tubos: __, ...opciones } = crearMueble('bajo').opciones;
    const viejo = { ...crearMueble('bajo'), opciones } as Mueble;
    expect(completarMueble(viejo)).toEqual({ ...viejo, opciones: { ...opciones, modulos: 1, tubos: 0 } });
  });
  it('una configuración guardada antes recibe parámetros y materiales nuevos, sin perder los cambios', () => {
    const { techo: _, ...parametros } = { ...configuracion().parametros, z: 150 };
    const materiales = configuracion().materiales.filter((m) => m.tipo !== 'madera').map((m) => ({ ...m, color: 'Gris' }));
    const sinPrecio = materiales.map(({ precio: _, ...m }) => m as Material);
    const c = completarConfiguracion({ parametros: parametros as Parametros, materiales: sinPrecio });
    expect(c).toMatchObject({ precios: {}, comercial: { margen: 30, impuesto: 18, moneda: 'S/' } });
    expect(c.parametros).toMatchObject({ z: 150, techo: 2400 });
    expect(c.materiales.slice(0, materiales.length)).toEqual(materiales);
    expect(c.materiales.some((m) => m.tipo === 'madera')).toBe(true);
  });
  it('duplicar crea un mueble independiente', () => {
    const original = crearMueble('bajo');
    const copia = duplicarMueble(original);
    expect(copia.id).not.toBe(original.id);
    expect(copia.nombre).toBe('Bajo de cocina (copia)');
    copia.medidas.largo = 1;
    expect(original.medidas.largo).toBe(800);
  });
});

describe('planchas propias del proyecto', () => {
  const base = configuracion();
  base.materiales.find((m) => m.id === 'mdp-blanco-18')!.precio = 200;
  const conPlancha = (largo: number, ancho: number, cobro: 'plancha' | 'area' = 'plancha') => {
    const vacio = crearProyecto('Casa', [crearMueble('ropero')]);
    const proyecto = {
      ...vacio,
      planchas: { 'mdp-blanco-18': { largo, ancho } },
      cotizacion: { ...vacio.cotizacion, ajustes: { cobro } },
    };
    const c = configuracionDelProyecto(proyecto, base);
    const muebles = proyecto.muebles.map((mueble) => ({ mueble, resultado: calcular(mueble, c) }));
    const plano = calcularPlano(muebles.map((m) => ({ nombre: m.mueble.nombre, piezas: m.resultado.piezas })), c);
    return { c, muebles, plano, cotizacion: calcularCotizacion({ proyecto, muebles, plano, configuracion: c }) };
  };
  const tablero = (r: ReturnType<typeof conPlancha>) => r.cotizacion.conceptos.find((x) => x.clave === 'material-mdp-blanco-18')!;

  it('con una plancha más chica se compran más, y la cotización las cobra', () => {
    const chica = conPlancha(2440, 1220);
    // 12.88 m² de piezas: en planchas de 2.98 m² hacen falta 5 o más.
    expect(chica.plano.grupos[0]!.planchas.length).toBeGreaterThanOrEqual(5);
    expect(tablero(chica).cantidad).toBe(chica.plano.grupos[0]!.planchas.length);
    expect(conPlancha(2440, 2150).plano.grupos[0]!.planchas).toHaveLength(3);
  });
  it('el cobro por área usa la plancha del proyecto', () => {
    const [grande, chica] = [conPlancha(2440, 2150, 'area'), conPlancha(2440, 1220, 'area')];
    expect(tablero(chica).cantidad / tablero(grande).cantidad).toBeCloseTo(2150 / 1220, 6);
  });
  it('si una pieza no cabe lo dice, con la medida útil de esa plancha', () => {
    const { muebles } = conPlancha(1830, 2440);
    expect(errores(muebles[0]!.resultado)).toEqual([]);
    const corta = conPlancha(1830, 1220).muebles[0]!.resultado;
    expect(errores(corta)).toContain('pieza-no-cabe');
    expect(corta.avisos.find((a) => a.codigo === 'pieza-no-cabe')!.mensaje).toContain('1810 × 1200');
  });
  it('no cambia la configuración ni los demás materiales', () => {
    const { c } = conPlancha(2440, 1220);
    expect(base.materiales.find((m) => m.id === 'mdp-blanco-18')!.plancha).toEqual({ largo: 2440, ancho: 2150 });
    expect(c.materiales.filter((m, i) => m !== base.materiales[i]).map((m) => m.id)).toEqual(['mdp-blanco-18']);
  });
  it('sin cambios devuelve la misma configuración', () => {
    expect(configuracionDelProyecto(crearProyecto('x'), base)).toBe(base);
  });
});
