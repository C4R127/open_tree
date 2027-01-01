import { MATERIALES_INICIALES } from './catalogo/materiales';
import { esDeCocina, fichaDe } from './catalogo/muebles';
import { PARAMETROS_INICIALES } from './catalogo/parametros';
import { COMERCIAL_INICIAL, TALLER_INICIAL } from './catalogo/precios';
import type { Comercial, Configuracion, Mueble, TipoMueble } from './motor/tipos';

export interface Proyecto {
  id: string;
  nombre: string;
  /** Fecha del último cambio, en milisegundos. */
  modificado: number;
  muebles: Mueble[];
  /** Cantidades de herrajes que el usuario cambió, por id de herraje. */
  herrajes: Record<string, number>;
  cotizacion: DatosCotizacion;
  /** Medida de la plancha donde se cortará este proyecto, si no es la de Configuración. Por id de material. */
  planchas: Record<string, MedidaPlancha>;
}

export interface MedidaPlancha {
  largo: number;
  ancho: number;
}

export interface DatosCotizacion {
  /** Lo que este proyecto cambia de los valores de Configuración. */
  ajustes: Partial<Comercial>;
  /** Precios solo para este proyecto, por clave de concepto. */
  precios: Record<string, number>;
  /** Importes del proyecto completo. */
  corte: number;
  manoObra: number;
  otros: number;
  numero: string;
  cliente: string;
  notas: string;
}

const COTIZACION_VACIA: DatosCotizacion = {
  ajustes: {}, precios: {}, corte: 0, manoObra: 0, otros: 0, numero: '', cliente: '', notas: '',
};

/** `crypto.randomUUID` solo existe en páginas seguras; en una red local por http no está. */
export const nuevoId = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');

export const crearProyecto = (nombre: string, muebles: Mueble[] = []): Proyecto => ({
  id: nuevoId(),
  nombre,
  modificado: Date.now(),
  muebles,
  herrajes: {},
  cotizacion: COTIZACION_VACIA,
  planchas: {},
});

export function crearMueble(tipo: TipoMueble): Mueble {
  const { nombre, medidas, opciones, materiales } = fichaDe(tipo);
  return {
    id: nuevoId(),
    tipo,
    nombre,
    cantidad: 1,
    medidas: { ...medidas },
    origen: 'mueble',
    materiales: { ...materiales },
    opciones: { ...opciones },
  };
}

export const duplicarMueble = (mueble: Mueble): Mueble => ({
  ...structuredClone(mueble),
  id: nuevoId(),
  nombre: `${mueble.nombre} (copia)`,
});

/** Cambia el tipo sin perder lo que el usuario ya escribió. */
export function cambiarTipo(mueble: Mueble, tipo: TipoMueble): Mueble {
  const antes = fichaDe(mueble.tipo);
  const ahora = fichaDe(tipo);
  const { largo, alto, ancho } = mueble.medidas;
  const sinTocar = largo === antes.medidas.largo && alto === antes.medidas.alto && ancho === antes.medidas.ancho;
  return {
    ...mueble,
    tipo,
    nombre: mueble.nombre === antes.nombre ? ahora.nombre : mueble.nombre,
    medidas: sinTocar ? { ...ahora.medidas } : mueble.medidas,
    // Una puerta o una repisa solo significan lo mismo entre los dos muebles de cocina.
    opciones: esDeCocina(mueble.tipo) && esDeCocina(tipo) ? mueble.opciones : { ...ahora.opciones, cantos: mueble.opciones.cantos },
    // La mesa es de madera maciza y los demás, de tablero.
    materiales: (mueble.tipo === 'mesa') === (tipo === 'mesa') ? mueble.materiales : { ...ahora.materiales },
  };
}

/** Un mueble guardado en una versión anterior recibe las opciones que no existían. */
export const completarMueble = (mueble: Mueble): Mueble => ({
  ...mueble,
  opciones: { ...fichaDe(mueble.tipo).opciones, ...mueble.opciones },
});

/** Un proyecto guardado en una versión anterior no tiene cantidades de herrajes ni cotización. */
export const completarProyecto = (proyecto: Proyecto): Proyecto => ({
  ...proyecto,
  muebles: proyecto.muebles.map(completarMueble),
  herrajes: proyecto.herrajes ?? {},
  cotizacion: { ...COTIZACION_VACIA, ...proyecto.cotizacion },
  planchas: proyecto.planchas ?? {},
});

/** La configuración con las medidas de plancha de este proyecto. */
export function configuracionDelProyecto({ planchas }: Proyecto, configuracion: Configuracion): Configuracion {
  if (!Object.keys(planchas).length) return configuracion;
  return {
    ...configuracion,
    materiales: configuracion.materiales.map((m) => (m.plancha && planchas[m.id] ? { ...m, plancha: planchas[m.id]! } : m)),
  };
}

/** Una configuración guardada en una versión anterior recibe los parámetros y materiales nuevos. */
export const completarConfiguracion = ({
  parametros, materiales, precios, comercial, taller,
}: Pick<Configuracion, 'parametros' | 'materiales'> & Partial<Configuracion>): Configuracion => ({
  parametros: { ...PARAMETROS_INICIALES, ...parametros },
  precios: precios ?? {},
  comercial: { ...COMERCIAL_INICIAL, ...comercial },
  taller: { ...TALLER_INICIAL, ...taller },
  materiales: [...materiales.map((m) => ({ ...m, precio: m.precio ?? 0 })), ...MATERIALES_INICIALES.filter((nuevo) => !materiales.some((m) => m.id === nuevo.id))],
});
