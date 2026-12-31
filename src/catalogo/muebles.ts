import type { Medidas, Opciones, TipoMueble } from '../motor/tipos';

export interface FichaMueble {
  tipo: TipoMueble;
  nombre: string;
  /** Nombre corto para botones. */
  corto: string;
  descripcion: string;
  disponible: boolean;
  medidas: Medidas;
}

/** Tipos de mueble, en el orden en que se muestran. */
export const MUEBLES: FichaMueble[] = [
  { tipo: 'bajo', nombre: 'Bajo de cocina', corto: 'Bajo cocina', descripcion: 'Con puertas o cajones, sobre patas', disponible: true, medidas: { largo: 800, alto: 900, ancho: 600 } },
  { tipo: 'alto', nombre: 'Alto de cocina', corto: 'Alto cocina', descripcion: 'Cuelga de la pared', disponible: true, medidas: { largo: 800, alto: 700, ancho: 320 } },
  { tipo: 'ropero', nombre: 'Ropero', corto: 'Ropero / Clóset', descripcion: 'Batiente, corredizo o abierto', disponible: false, medidas: { largo: 1800, alto: 2400, ancho: 600 } },
  { tipo: 'estante', nombre: 'Estante', corto: 'Estante / Librero', descripcion: 'Repisas a la vista', disponible: false, medidas: { largo: 900, alto: 1800, ancho: 300 } },
  { tipo: 'comoda', nombre: 'Cómoda', corto: 'Cómoda', descripcion: 'Cajones en una o más columnas', disponible: false, medidas: { largo: 1000, alto: 900, ancho: 450 } },
  { tipo: 'escritorio', nombre: 'Escritorio', corto: 'Escritorio', descripcion: 'Con cajonera opcional', disponible: false, medidas: { largo: 1200, alto: 750, ancho: 600 } },
  { tipo: 'mesa', nombre: 'Mesa', corto: 'Mesa', descripcion: 'De madera maciza', disponible: false, medidas: { largo: 1600, alto: 750, ancho: 900 } },
];

export const fichaDe = (tipo: TipoMueble): FichaMueble => MUEBLES.find((m) => m.tipo === tipo)!;

export const OPCIONES_INICIALES: Opciones = {
  frente: 'puertas',
  puertas: 2,
  repisas: 1,
  cajones: 3,
  llegaAlTecho: false,
};
