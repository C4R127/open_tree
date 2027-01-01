import type { Medidas, Mueble, Opciones, TipoMueble } from '../motor/tipos';

export interface FichaMueble {
  tipo: TipoMueble;
  nombre: string;
  /** Nombre corto para botones. */
  corto: string;
  descripcion: string;
  medidas: Medidas;
  opciones: Opciones;
  materiales: Mueble['materiales'];
}

const OPCIONES: Opciones = {
  frente: 'puertas',
  puertas: 2,
  repisas: 1,
  cajones: 3,
  modulos: 1,
  sistema: 'batientes',
  tubos: 0,
  columnas: 1,
  cajonera: true,
  llegaAlTecho: false,
  cantos: 'visibles',
  vetaCajones: 'horizontal',
};

const TABLERO = { cuerpo: 'mdp-blanco-18', frente: 'mdp-blanco-18', fondo: 'mdf-blanco-3' };

/** Tipos de mueble con sus valores iniciales, en el orden en que se muestran. */
export const MUEBLES: FichaMueble[] = [
  {
    tipo: 'bajo', nombre: 'Bajo de cocina', corto: 'Bajo cocina', descripcion: 'Con puertas o cajones, sobre patas',
    medidas: { largo: 800, alto: 900, ancho: 600 }, opciones: OPCIONES, materiales: TABLERO,
  },
  {
    tipo: 'alto', nombre: 'Alto de cocina', corto: 'Alto cocina', descripcion: 'Cuelga de la pared',
    medidas: { largo: 800, alto: 700, ancho: 320 }, opciones: OPCIONES, materiales: TABLERO,
  },
  {
    tipo: 'ropero', nombre: 'Ropero', corto: 'Ropero / Clóset', descripcion: 'Batiente, corredizo o abierto',
    medidas: { largo: 1800, alto: 2400, ancho: 600 }, materiales: TABLERO,
    opciones: { ...OPCIONES, modulos: 2, puertas: 4, repisas: 2, tubos: 1, llegaAlTecho: true },
  },
  {
    tipo: 'estante', nombre: 'Estante', corto: 'Estante / Librero', descripcion: 'Repisas a la vista',
    medidas: { largo: 900, alto: 1800, ancho: 300 }, opciones: { ...OPCIONES, repisas: 4 }, materiales: TABLERO,
  },
  {
    tipo: 'comoda', nombre: 'Cómoda', corto: 'Cómoda', descripcion: 'Cajones en una o más columnas',
    medidas: { largo: 1000, alto: 900, ancho: 450 }, opciones: { ...OPCIONES, cajones: 4 }, materiales: TABLERO,
  },
  {
    tipo: 'escritorio', nombre: 'Escritorio', corto: 'Escritorio', descripcion: 'Con cajonera opcional',
    medidas: { largo: 1200, alto: 750, ancho: 600 }, opciones: OPCIONES, materiales: TABLERO,
  },
  {
    tipo: 'mesa', nombre: 'Mesa', corto: 'Mesa', descripcion: 'De madera maciza',
    medidas: { largo: 1600, alto: 750, ancho: 900 }, opciones: OPCIONES, materiales: { ...TABLERO, cuerpo: 'pino-25' },
  },
];

export const fichaDe = (tipo: TipoMueble): FichaMueble => MUEBLES.find((m) => m.tipo === tipo)!;

export const esDeCocina = (tipo: TipoMueble): boolean => tipo === 'bajo' || tipo === 'alto';

/** Qué materiales de los elegidos lleva el mueble. */
export function partesQueUsa({ tipo, opciones }: Mueble): (keyof Mueble['materiales'])[] {
  if (tipo === 'mesa' || (tipo === 'escritorio' && !opciones.cajonera)) return ['cuerpo'];
  return tipo === 'estante' ? ['cuerpo', 'fondo'] : ['cuerpo', 'frente', 'fondo'];
}

export function tieneCajones({ tipo, opciones: o }: Mueble): boolean {
  if (tipo === 'bajo') return o.frente === 'cajones';
  if (tipo === 'ropero') return o.cajones > 0;
  if (tipo === 'escritorio') return o.cajonera;
  return tipo === 'comoda';
}
