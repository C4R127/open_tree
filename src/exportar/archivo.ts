import { MUEBLES } from '../catalogo/muebles';
import { PARAMETROS_INICIALES } from '../catalogo/parametros';
import type { Configuracion, Material, Mueble, Parametros } from '../motor/tipos';
import type { Proyecto } from '../proyecto';

const FORMATO = 'trazado';
const VERSION = 1;

/** El archivo no se puede usar. El mensaje está escrito para el usuario. */
export class ErrorArchivo extends Error {}

export interface ContenidoArchivo {
  proyecto: Proyecto;
  configuracion: Configuracion;
}

/** Incluye la configuración: con otros parámetros, el mismo proyecto daría otras medidas. */
export const escribirArchivo = (proyecto: Proyecto, configuracion: Configuracion): string =>
  JSON.stringify({ formato: FORMATO, version: VERSION, proyecto, configuracion }, null, 2);

type Objeto = Record<string, unknown>;

function exigir(condicion: boolean): asserts condicion {
  if (!condicion) throw new ErrorArchivo('El archivo está incompleto o dañado. Tus proyectos no cambiaron.');
}

function objeto(valor: unknown): Objeto {
  exigir(typeof valor === 'object' && valor !== null && !Array.isArray(valor));
  return valor as Objeto;
}
function lista(valor: unknown): unknown[] {
  exigir(Array.isArray(valor));
  return valor as unknown[];
}
function texto(valor: unknown): string {
  exigir(typeof valor === 'string');
  return valor as string;
}
function logico(valor: unknown): boolean {
  exigir(typeof valor === 'boolean');
  return valor as boolean;
}
function numero(valor: unknown, minimo = -Infinity): number {
  exigir(typeof valor === 'number' && Number.isFinite(valor) && valor >= minimo);
  return valor as number;
}
function positivo(valor: unknown): number {
  const n = numero(valor);
  exigir(n > 0);
  return n;
}
/** JSON guarda como `null` un campo que el usuario dejó vacío. */
const campo = (valor: unknown): number => (valor === null ? NaN : numero(valor));
function opcion<T extends string>(valor: unknown, validas: readonly T[]): T {
  exigir(validas.includes(valor as T));
  return valor as T;
}

function leerMueble(valor: unknown): Mueble {
  const m = objeto(valor);
  const medidas = objeto(m.medidas);
  const materiales = objeto(m.materiales);
  const opciones = objeto(m.opciones);
  return {
    id: texto(m.id),
    tipo: opcion(m.tipo, MUEBLES.map((x) => x.tipo)),
    nombre: texto(m.nombre),
    cantidad: campo(m.cantidad),
    medidas: { largo: campo(medidas.largo), alto: campo(medidas.alto), ancho: campo(medidas.ancho) },
    origen: opcion(m.origen, ['hueco', 'mueble']),
    materiales: { cuerpo: texto(materiales.cuerpo), frente: texto(materiales.frente), fondo: texto(materiales.fondo) },
    opciones: {
      frente: opcion(opciones.frente, ['puertas', 'cajones']),
      puertas: campo(opciones.puertas),
      repisas: campo(opciones.repisas),
      cajones: campo(opciones.cajones),
      llegaAlTecho: logico(opciones.llegaAlTecho),
    },
  };
}

function leerMaterial(valor: unknown): Material {
  const m = objeto(valor);
  const plancha = objeto(m.plancha);
  return {
    id: texto(m.id),
    nombre: texto(m.nombre),
    color: texto(m.color),
    tipo: opcion(m.tipo, ['tablero', 'fondo']),
    espesor: positivo(m.espesor),
    plancha: { largo: positivo(plancha.largo), ancho: positivo(plancha.ancho) },
    conVeta: logico(m.conVeta),
    admiteCanto: logico(m.admiteCanto),
    resisteHumedad: logico(m.resisteHumedad),
    densidad: m.densidad === null ? null : positivo(m.densidad),
    activo: logico(m.activo),
  };
}

function leerParametros(valor: unknown): Parametros {
  const p = objeto(valor);
  const claves = Object.keys(PARAMETROS_INICIALES) as (keyof Parametros)[];
  return Object.fromEntries(claves.map((clave) => [clave, numero(p[clave], 0)])) as unknown as Parametros;
}

function leerConfiguracion(valor: unknown): Configuracion {
  const configuracion = objeto(valor);
  return {
    parametros: leerParametros(configuracion.parametros),
    materiales: lista(configuracion.materiales).map(leerMaterial),
  };
}

/** Compara el contenido, sin que importe en qué orden se guardaron los campos. */
export const mismaConfiguracion = (a: Configuracion, b: Configuracion): boolean =>
  JSON.stringify(leerConfiguracion(a)) === JSON.stringify(leerConfiguracion(b));

/** Lee un archivo guardado con `escribirArchivo`. Lanza `ErrorArchivo` si no es válido. */
export function leerArchivo(contenido: string): ContenidoArchivo {
  let datos: Objeto;
  try {
    datos = objeto(JSON.parse(contenido));
  } catch {
    throw new ErrorArchivo('Este archivo no es un proyecto de Trazado.');
  }
  if (datos.formato !== FORMATO) throw new ErrorArchivo('Este archivo no es un proyecto de Trazado.');
  if (datos.version !== VERSION) throw new ErrorArchivo('Este archivo se guardó con otra versión de Trazado y no se puede abrir.');

  const proyecto = objeto(datos.proyecto);
  return {
    proyecto: {
      id: texto(proyecto.id),
      nombre: texto(proyecto.nombre),
      modificado: numero(proyecto.modificado),
      muebles: lista(proyecto.muebles).map(leerMueble),
    },
    configuracion: leerConfiguracion(datos.configuracion),
  };
}
