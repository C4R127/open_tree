import { describe, expect, it } from 'vitest';
import { ErrorArchivo, escribirArchivo, leerArchivo, mismaConfiguracion } from '../src/exportar/archivo';
import { crearMueble, crearProyecto } from '../src/proyecto';
import { configuracion } from './ayudas';

const conf = configuracion({ z: 120 });
const proyecto = { ...crearProyecto('Casa'), muebles: [crearMueble('bajo'), crearMueble('alto')] };
const crudo = () => JSON.parse(escribirArchivo(proyecto, conf));
const leer = (datos: unknown) => leerArchivo(JSON.stringify(datos));

describe('archivo de proyecto', () => {
  it('devuelve lo mismo que se guardó', () => {
    expect(leerArchivo(escribirArchivo(proyecto, conf))).toEqual({ proyecto, configuracion: conf });
  });
  it('reconoce su propia configuración y detecta una distinta', () => {
    const { configuracion: leida } = leerArchivo(escribirArchivo(proyecto, conf));
    expect(mismaConfiguracion(leida, conf)).toBe(true);
    expect(mismaConfiguracion(leida, configuracion({ z: 121 }))).toBe(false);
  });
  it('conserva los campos que quedaron vacíos', () => {
    const vacio = structuredClone(proyecto);
    vacio.muebles[0]!.medidas.largo = NaN;
    expect(leerArchivo(escribirArchivo(vacio, conf)).proyecto.muebles[0]!.medidas.largo).toBeNaN();
  });

  it.each([
    ['no es JSON', () => leerArchivo('hola')],
    ['es otro JSON', () => leer({ nombre: 'x' })],
    ['es null', () => leer(null)],
    ['versión futura', () => leer({ ...crudo(), version: 99 })],
    ['muebles no es una lista', () => leer({ ...crudo(), proyecto: { ...crudo().proyecto, muebles: {} } })],
    ['mueble con medidas de texto', () => {
      const d = crudo();
      d.proyecto.muebles[0].medidas.largo = '800';
      return leer(d);
    }],
    ['mueble sin opciones', () => {
      const d = crudo();
      delete d.proyecto.muebles[0].opciones;
      return leer(d);
    }],
    ['tipo de mueble desconocido', () => {
      const d = crudo();
      d.proyecto.muebles[0].tipo = 'nave';
      return leer(d);
    }],
    ['material sin plancha', () => {
      const d = crudo();
      delete d.configuracion.materiales[0].plancha;
      return leer(d);
    }],
    ['parámetro que falta', () => {
      const d = crudo();
      delete d.configuracion.parametros.g;
      return leer(d);
    }],
    ['espesor negativo', () => {
      const d = crudo();
      d.configuracion.materiales[0].espesor = -18;
      return leer(d);
    }],
  ])('rechaza el archivo si %s', (_, accion) => expect(accion).toThrow(ErrorArchivo));
});
