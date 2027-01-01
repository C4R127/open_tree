import { MUEBLES } from '../catalogo/muebles';
import { PARAMETROS_INICIALES } from '../catalogo/parametros';
import { MARGEN_MAXIMO } from '../catalogo/precios';
import type { Comercial, Configuracion, Material, Mueble, Opciones, Parametros, Taller } from '../motor/tipos';
import { completarConfiguracion, completarMueble, type Proyecto } from '../proyecto';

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
/** Lee solo las claves presentes: las que faltan son de versiones posteriores al archivo. */
const presentes = <T,>(o: Objeto, lectores: { [K in keyof T]: (valor: unknown) => T[K] }): Partial<T> =>
  Object.fromEntries(
    (Object.keys(lectores) as (keyof T & string)[]).filter((k) => o[k] !== undefined).map((k) => [k, lectores[k](o[k])]),
  ) as Partial<T>;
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
  const opciones = presentes<Opciones>(objeto(m.opciones), {
    frente: (v) => opcion(v, ['puertas', 'cajones']),
    puertas: campo,
    repisas: campo,
    cajones: campo,
    modulos: campo,
    sistema: (v) => opcion(v, ['batientes', 'corredizas', 'abierto']),
    tubos: campo,
    columnas: campo,
    cajonera: logico,
    llegaAlTecho: logico,
    cantos: (v) => opcion(v, ['visibles', 'todos']),
    vetaCajones: (v) => opcion(v, ['horizontal', 'vertical']),
  });
  return completarMueble({
    id: texto(m.id),
    tipo: opcion(m.tipo, MUEBLES.map((x) => x.tipo)),
    nombre: texto(m.nombre),
    cantidad: campo(m.cantidad),
    medidas: { largo: campo(medidas.largo), alto: campo(medidas.alto), ancho: campo(medidas.ancho) },
    origen: opcion(m.origen, ['hueco', 'mueble']),
    materiales: { cuerpo: texto(materiales.cuerpo), frente: texto(materiales.frente), fondo: texto(materiales.fondo) },
    opciones: opciones as Opciones,
  });
}

function leerMaterial(valor: unknown): Material {
  const m = objeto(valor);
  const tipo = opcion(m.tipo, ['tablero', 'fondo', 'madera']);
  const plancha = tipo === 'madera' ? null : objeto(m.plancha);
  return {
    id: texto(m.id),
    nombre: texto(m.nombre),
    color: texto(m.color),
    tipo,
    espesor: positivo(m.espesor),
    plancha: plancha && { largo: positivo(plancha.largo), ancho: positivo(plancha.ancho) },
    conVeta: logico(m.conVeta),
    admiteCanto: logico(m.admiteCanto),
    resisteHumedad: logico(m.resisteHumedad),
    densidad: m.densidad === null ? null : positivo(m.densidad),
    precio: numero(m.precio ?? 0, 0),
    activo: logico(m.activo),
  };
}

function leerParametros(valor: unknown): Parametros {
  const lector = (v: unknown) => numero(v, 0);
  const lectores = Object.fromEntries(Object.keys(PARAMETROS_INICIALES).map((clave) => [clave, lector]));
  return presentes<Parametros>(objeto(valor), lectores as Record<keyof Parametros, typeof lector>) as Parametros;
}

const LECTORES_COMERCIAL: { [K in keyof Comercial]: (valor: unknown) => Comercial[K] } = {
  moneda: texto,
  cobro: (v) => opcion(v, ['plancha', 'area']),
  margen: (v) => {
    const n = numero(v, 0);
    exigir(n <= MARGEN_MAXIMO);
    return n;
  },
  impuesto: (v) => numero(v, 0),
  merma: (v) => numero(v, 0),
  plazo: texto,
  vigencia: texto,
};

/** Números desde cero, por clave. */
const registro = (valor: unknown): Record<string, number> =>
  Object.fromEntries(Object.entries(objeto(valor ?? {})).map(([clave, v]) => [clave, numero(v, 0)]));

function leerCotizacion(valor: unknown): Proyecto['cotizacion'] {
  const c = objeto(valor ?? {});
  const importe = (v: unknown) => numero(v ?? 0, 0);
  return {
    ajustes: presentes<Comercial>(objeto(c.ajustes ?? {}), LECTORES_COMERCIAL),
    precios: registro(c.precios),
    corte: importe(c.corte),
    manoObra: importe(c.manoObra),
    otros: importe(c.otros),
    numero: texto(c.numero ?? ''),
    cliente: texto(c.cliente ?? ''),
    notas: texto(c.notas ?? ''),
  };
}

function leerConfiguracion(valor: unknown): Configuracion {
  const configuracion = objeto(valor);
  return completarConfiguracion({
    parametros: leerParametros(configuracion.parametros),
    materiales: lista(configuracion.materiales).map(leerMaterial),
    precios: registro(configuracion.precios),
    comercial: presentes<Comercial>(objeto(configuracion.comercial ?? {}), LECTORES_COMERCIAL) as Comercial,
    taller: presentes<Taller>(objeto(configuracion.taller ?? {}), { nombre: texto, contacto: texto }) as Taller,
  });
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
      herrajes: registro(proyecto.herrajes),
      cotizacion: leerCotizacion(proyecto.cotizacion),
      planchas: Object.fromEntries(
        Object.entries(objeto(proyecto.planchas ?? {})).map(([id, valor]) => {
          const { largo, ancho } = objeto(valor);
          return [id, { largo: positivo(largo), ancho: positivo(ancho) }];
        }),
      ),
    },
    configuracion: leerConfiguracion(datos.configuracion),
  };
}
