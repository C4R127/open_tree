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
  tipo: 'tablero' | 'fondo' | 'madera';
  /** En la madera maciza, el de la tapa de la mesa. */
  espesor: number;
  /** `null` en la madera maciza, que se pide a medida. */
  plancha: { largo: number; ancho: number } | null;
  conVeta: boolean;
  /** Falso en materiales que se sellan o van ocultos: sus piezas no llevan canto. */
  admiteCanto: boolean;
  /** Tablero para cocina y baño. */
  resisteHumedad: boolean;
  /** kg/m³. `null` si no se conoce: entonces el peso de las puertas no se evalúa. */
  densidad: number | null;
  /** Por plancha; en la madera maciza, por pie tablar. */
  precio: number;
  activo: boolean;
}

/** Valores editables en Configuración. `e`, `f` y `b` salen del material elegido. */
export interface Parametros {
  holguraLateral: number;
  holguraTecho: number;
  holguraSinTecho: number;
  /** Altura del zócalo o de las patas. */
  z: number;
  /** Altura del zócalo en estantes. */
  zEstante: number;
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
  /** Espesor del disco de corte. */
  disco: number;
  /** Lado mínimo de un retazo para guardarlo. */
  retazoMin: number;
  frenteCajonMin: number;
  repisaMax18: number;
  repisaMax15: number;
  puertaAnchoMax: number;
  puertaAltoMax: number;
  puertaPesoMax: number;
  roperoAnchoMin: number;
  /** Alto del techo, para saber si el ropero se levanta armado. */
  techo: number;
  /** Alto del frente de los cajones interiores del ropero. */
  frenteRopero: number;
  /** Fondo que ocupan los rieles de las puertas corredizas. */
  corredizaRieles: number;
  corredizaAlto: number;
  /** Lo que se pisan dos hojas corredizas. */
  corredizaTraslape: number;
  /** Largo interior de la cajonera del escritorio. */
  cajoneraLargo: number;
  cajoneraAlto: number;
  /** Lado de la pata cuadrada de la mesa. */
  mesaPata: number;
  mesaFaldonAlto: number;
  mesaFaldonEspesor: number;
  /** Lo que sobresale la tapa de la mesa, por lado. */
  mesaVuelo: number;
  /** Porcentaje de canto que se compra de más. */
  despunte: number;
  /** Hasta qué alto (mm) y peso (kg) bastan 2, 3 y 4 bisagras. */
  bisagra2Alto: number;
  bisagra2Peso: number;
  bisagra3Alto: number;
  bisagra3Peso: number;
  bisagra4Alto: number;
  bisagra4Peso: number;
  tornillosPorUnion: number;
  soportesPorRepisa: number;
  soportesPorTubo: number;
  /** Soportes para colgar cada mueble alto. */
  soportesColgar: number;
  /** Patas del mueble bajo, y las que lleva si pasa de `patasLimite`. */
  patas: number;
  patasLargo: number;
  patasLimite: number;
  /** Ancho de frente desde el que lleva dos jaladores. */
  jaladorLimite: number;
}

/** Cómo se pasa del costo al precio. Cada proyecto puede cambiarlo. */
export interface Comercial {
  moneda: string;
  /** Planchas enteras, o solo el área usada más la merma. */
  cobro: 'plancha' | 'area';
  /** % sobre el precio de venta. */
  margen: number;
  impuesto: number;
  merma: number;
  plazo: string;
  vigencia: string;
}

/** Datos del taller que aparecen en la cotización. */
export interface Taller {
  nombre: string;
  contacto: string;
}

/** Todo lo que el motor necesita saber además del mueble. */
export interface Configuracion {
  parametros: Parametros;
  materiales: Material[];
  /** Precio de cantos y herrajes, por clave. Lo que falta vale 0. */
  precios: Record<string, number>;
  comercial: Comercial;
  taller: Taller;
}

export interface Medidas {
  largo: number;
  alto: number;
  ancho: number;
}

export interface Opciones {
  /** Qué cubre el frente del mueble bajo. */
  frente: 'puertas' | 'cajones';
  puertas: number;
  /** Por módulo en el estante; en total en los demás. */
  repisas: number;
  /** Por columna en la cómoda; en total en los demás. */
  cajones: number;
  /** Ropero y estante. */
  modulos: number;
  /** Puertas del ropero. */
  sistema: 'batientes' | 'corredizas' | 'abierto';
  /** Tubos de colgar del ropero. */
  tubos: number;
  /** Columnas de cajones de la cómoda. */
  columnas: number;
  /** Si el escritorio lleva cajonera. */
  cajonera: boolean;
  /** Solo cuenta si se midió el hueco. */
  llegaAlTecho: boolean;
  /** `todos` agrega canto delgado a los lados que irían sin canto. */
  cantos: 'visibles' | 'todos';
  /** Hacia dónde corre la veta en los frentes de cajón. */
  vetaCajones: 'horizontal' | 'vertical';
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

/** Punto en mm: `x` de izquierda a derecha, `y` hacia arriba y `z` de la pared al frente. */
export interface Punto {
  x: number;
  y: number;
  z: number;
}

/**
 * Cómo va puesta la pieza, siempre paralela a los ejes:
 * - `lateral`: de pie y de perfil, como un lateral o un divisor.
 * - `horizontal`: acostada, como un piso o una repisa.
 * - `frontalVertical`: de frente, con el largo hacia arriba, como una puerta.
 * - `frontalHorizontal`: de frente, con el largo a lo ancho del mueble, como un zócalo.
 * - `costado`: de perfil, con el largo hacia el fondo, como el lateral de un cajón.
 */
export type Orientacion = 'lateral' | 'horizontal' | 'frontalVertical' | 'frontalHorizontal' | 'costado';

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
  /** Lado de la pieza que sigue la veta de la plancha. */
  veta: 'largo' | 'ancho';
  orientacion: Orientacion;
  /** Esquina izquierda, inferior y trasera de cada unidad, en un solo mueble. */
  posicion: Punto[];
}

export interface Aviso {
  nivel: 'error' | 'advertencia';
  codigo: string;
  titulo: string;
  mensaje: string;
}

export interface Herraje {
  /** Igual en dos muebles si se compra como un solo artículo. */
  id: string;
  nombre: string;
  detalle: string;
  /** Ya incluye la cantidad de muebles. */
  cantidad: number;
  unidad: 'u.' | 'pares';
  /** Clave de su precio en Configuración. */
  precioClave: string;
  /** Cuántas veces se cobra ese precio por unidad: los metros de un tubo, o 1. */
  factor: number;
}

export interface Resultado {
  /** Vacía si hay algún error. */
  piezas: Pieza[];
  /** Cantidades sugeridas. Vacía si hay algún error. */
  herrajes: Herraje[];
  avisos: Aviso[];
  /** Medidas del mueble terminado, tras descontar holguras. */
  medidas: Medidas;
  /** Medidas intermedias que se muestran al usuario. */
  datos: {
    Li?: number;
    Pc?: number;
    corredera?: number;
    tubo?: { largo: number; cantidad: number };
    /** Espacio libre entre repisas del estante. */
    luz?: number;
  };
}
