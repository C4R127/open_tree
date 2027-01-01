import { describe, expect, it } from 'vitest';
import { ErrorArchivo, escribirArchivo, leerArchivo, mismaConfiguracion } from '../src/exportar/archivo';
import { crearMueble, crearProyecto } from '../src/proyecto';
import { configuracion } from './ayudas';

const conf = configuracion({ z: 120 });
const proyecto = { ...crearProyecto('Casa'), muebles: [crearMueble('bajo'), crearMueble('alto')] };
const conHerrajes = {
  ...proyecto,
  herrajes: { bisagra: 7 },
  planchas: { 'mdp-blanco-18': { largo: 2440, ancho: 1830 } },
  cotizacion: { ...proyecto.cotizacion, cliente: 'Ana', manoObra: 10, ajustes: { margen: 25 }, precios: { bisagra: 4 } },
};
const crudo = () => JSON.parse(escribirArchivo(proyecto, conf));
const leer = (datos: unknown) => leerArchivo(JSON.stringify(datos));

describe('archivo de proyecto', () => {
  it('devuelve lo mismo que se guardó', () => {
    expect(leerArchivo(escribirArchivo(conHerrajes, conf))).toEqual({ proyecto: conHerrajes, configuracion: conf });
  });
  it('reconoce su propia configuración y detecta una distinta', () => {
    const { configuracion: leida } = leerArchivo(escribirArchivo(proyecto, conf));
    expect(mismaConfiguracion(leida, conf)).toBe(true);
    expect(mismaConfiguracion(leida, configuracion({ z: 121 }))).toBe(false);
  });
  it('abre los archivos guardados antes de la fase 3', () => {
    const d = crudo();
    for (const m of d.proyecto.muebles) for (const k of ['modulos', 'sistema', 'columnas', 'tubos', 'cajonera', 'cantos', 'vetaCajones']) delete m.opciones[k];
    delete d.proyecto.herrajes;
    delete d.proyecto.cotizacion;
    delete d.proyecto.planchas;
    for (const k of ['precios', 'comercial', 'taller']) delete d.configuracion[k];
    for (const m of d.configuracion.materiales) delete m.precio;
    delete d.configuracion.parametros.techo;
    d.configuracion.materiales = d.configuracion.materiales.filter((m: { tipo: string }) => m.tipo !== 'madera');
    expect(leer(d)).toEqual({ proyecto, configuracion: conf });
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
    ['margen de 100 %', () => {
      const d = crudo();
      d.configuracion.comercial.margen = 100;
      return leer(d);
    }],
    ['precio de texto', () => {
      const d = crudo();
      d.configuracion.precios = { bisagra: '5' };
      return leer(d);
    }],
    ['medida de plancha en cero', () => leer({ ...crudo(), proyecto: { ...crudo().proyecto, planchas: { x: { largo: 0, ancho: 10 } } } })],
    ['cantidad de herraje negativa', () => leer({ ...crudo(), proyecto: { ...crudo().proyecto, herrajes: { bisagra: -1 } } })],
    ['parámetro de texto', () => {
      const d = crudo();
      d.configuracion.parametros.g = '3';
      return leer(d);
    }],
    ['tablero sin medidas de plancha', () => {
      const d = crudo();
      d.configuracion.materiales[0].plancha = null;
      return leer(d);
    }],
    ['espesor negativo', () => {
      const d = crudo();
      d.configuracion.materiales[0].espesor = -18;
      return leer(d);
    }],
  ])('rechaza el archivo si %s', (_, accion) => expect(accion).toThrow(ErrorArchivo));
});
