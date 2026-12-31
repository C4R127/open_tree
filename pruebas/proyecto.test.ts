import { describe, expect, it } from 'vitest';
import { MUEBLES } from '../src/catalogo/muebles';
import { leerNumero } from '../src/interfaz/numero';
import { calcular } from '../src/motor';
import { cambiarTipo, crearMueble, duplicarMueble } from '../src/proyecto';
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
  it('todo mueble disponible se calcula sin errores con sus valores iniciales', () => {
    const disponibles = MUEBLES.filter((m) => m.disponible);
    expect(disponibles.map((m) => m.tipo)).toEqual(['bajo', 'alto']);
    for (const { tipo } of disponibles) expect(errores(calcular(crearMueble(tipo), configuracion()))).toEqual([]);
  });
  it('al cambiar de tipo toma las medidas del nuevo si no se tocaron', () => {
    const m = cambiarTipo(crearMueble('bajo'), 'alto');
    expect(m).toMatchObject({ tipo: 'alto', nombre: 'Alto de cocina', medidas: { largo: 800, alto: 700, ancho: 320 } });
  });
  it('al cambiar de tipo conserva lo que escribió el usuario', () => {
    const editado = { ...crearMueble('bajo'), nombre: 'Lavadero', medidas: { largo: 950, alto: 900, ancho: 600 } };
    expect(cambiarTipo(editado, 'alto')).toMatchObject({ nombre: 'Lavadero', medidas: { largo: 950, alto: 900, ancho: 600 } });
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
