/** Modelo de datos del despiece. Todas las medidas van en milímetros. */

export type Lado = 'largo1' | 'largo2' | 'ancho1' | 'ancho2';
export type Canto = 'ninguno' | 'delgado' | 'grueso';
export type Cantos = Record<Lado, Canto>;

export type TipoMueble =
  | 'bajo'
  | 'alto'
  | 'ropero'
  | 'estante'
  | 'comoda'
  | 'escritorio'
  | 'mesa';

export interface Material {
  id: string;
  nombre: string;
  color: string;
  tipo: 'tablero' | 'fondo';
  espesor: number;
  plancha: { largo: number; ancho: number };
  conVeta: boolean;
  /** Falso en materiales que se sellan o van ocultos: sus piezas no llevan canto. */
  admiteCanto: boolean;
  /** Tablero para cocina y baño. */
  resisteHumedad: boolean;
  /** kg/m³. `null` si no se conoce: entonces el peso de las puertas no se evalúa. */
  densidad: number | null;
  activo: boolean;
}

/** Valores editables en Configuración. `e`, `f` y `b` salen del material elegido. */
export interface Parametros {
  holguraLateral: number;
  holguraTecho: number;
  holguraSinTecho: number;
  /** Altura del zócalo o de las patas. */
  z: number;
  /** Espesor de la encimera. */
  tc: number;
  /** Separación entre puertas o frentes. */
  g: number;
  /** Separación entre cuerpo y puerta. */
  t: number;
  /** Holgura de corredera, por lado. */
  hc: number;
  /** Espesor del canto grueso. */
  cg: number;
  /** Espesor del canto delgado. */
  cd: number;
  /** Refilado de la plancha, por lado. */
  refilado: number;
  frenteCajonMin: number;
  repisaMax18: number;
  repisaMax15: number;
  puertaAnchoMax: number;
  puertaAltoMax: number;
  puertaPesoMax: number;
}

/** Todo lo que el motor necesita saber además del mueble. */
export interface Configuracion {
  parametros: Parametros;
  materiales: Material[];
}

export interface Medidas {
  largo: number;
  alto: number;
  ancho: number;
}

export interface Opciones {
  /** Qué cubre el frente del mueble bajo. El mueble alto siempre usa puertas. */
  frente: 'puertas' | 'cajones';
  puertas: number;
  repisas: number;
  cajones: number;
  /** Solo cuenta si se midió el hueco. */
  llegaAlTecho: boolean;
}

export interface Mueble {
  id: string;
  tipo: TipoMueble;
  nombre: string;
  cantidad: number;
  medidas: Medidas;
  origen: 'hueco' | 'mueble';
  materiales: { cuerpo: string; frente: string; fondo: string };
  opciones: Opciones;
}

export type GrupoPieza = 'cuerpo' | 'frentes' | 'cajones' | 'fondo';

export interface Pieza {
  id: string;
  muebleId: string;
  nombre: string;
  grupo: GrupoPieza;
  /** Unidades en total: ya incluye la cantidad de muebles. */
  cantidad: number;
  final: { largo: number; ancho: number; espesor: number };
  corte: { largo: number; ancho: number };
  cantos: Cantos;
  materialId: string;
  puedeGirar: boolean;
}

export interface Aviso {
  nivel: 'error' | 'advertencia';
  codigo: string;
  titulo: string;
  mensaje: string;
}

export interface Resultado {
  /** Vacía si hay algún error. */
  piezas: Pieza[];
  avisos: Aviso[];
  /** Medidas del mueble terminado, tras descontar holguras. */
  medidas: Medidas;
  /** Medidas intermedias que se muestran al usuario. */
  datos: { Li?: number; Pc?: number; corredera?: number };
}
