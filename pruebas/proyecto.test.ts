import { describe, expect, it } from 'vitest';
import { MUEBLES } from '../src/catalogo/muebles';
import { leerNumero } from '../src/interfaz/numero';
import { calcular } from '../src/motor';
import type { Material, Mueble, Parametros } from '../src/motor/tipos';
import { cambiarTipo, completarConfiguracion, completarMueble, crearMueble, duplicarMueble } from '../src/proyecto';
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
