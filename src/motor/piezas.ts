import { redondearAbajo } from './numeros';
import type { Cantos, GrupoPieza, Material, Medidas, Mueble, Orientacion, Parametros, Pieza, Punto } from './tipos';

/** Datos ya resueltos con los que trabaja la fórmula de cada mueble. */
export interface Contexto {
  mueble: Mueble;
  parametros: Parametros;
  /** Medidas exteriores del mueble terminado. */
  medidas: Medidas;
  cuerpo: Material;
  frente: Material;
  fondo: Material;
}

export const SIN_CANTO: Cantos = { largo1: 'ninguno', largo2: 'ninguno', ancho1: 'ninguno', ancho2: 'ninguno' };
/** “D 1 largo” en la especificación. */
export const DELGADO_1_LARGO: Cantos = { ...SIN_CANTO, largo1: 'delgado' };
/** “D 1 largo y 1 ancho”. */
export const DELGADO_LARGO_Y_ANCHO: Cantos = { ...DELGADO_1_LARGO, ancho1: 'delgado' };
/** “D 2 largos”. */
export const DELGADO_2_LARGOS: Cantos = { ...DELGADO_1_LARGO, largo2: 'delgado' };
/** “G 1 largo y 2 anchos”. */
export const GRUESO_LARGO_Y_ANCHOS: Cantos = { ...SIN_CANTO, largo1: 'grueso', ancho1: 'grueso', ancho2: 'grueso' };
/** “G 4 lados”. */
export const GRUESO_4_LADOS: Cantos = { largo1: 'grueso', largo2: 'grueso', ancho1: 'grueso', ancho2: 'grueso' };

interface DatosPieza {
  nombre: string;
  grupo: GrupoPieza;
  orientacion: Orientacion;
  /** Dónde va cada unidad. Su número es la cantidad por mueble. */
  en: Punto[];
  largo: number;
  ancho: number;
  material: Material;
  cantos?: Cantos;
  /** Solo si no es el del material: patas y faldones de la mesa. */
  espesor?: number;
  /** `largo` si no se indica. */
  veta?: Pieza['veta'];
}

const gruesos = (...cantos: Cantos[keyof Cantos][]) => cantos.filter((c) => c === 'grueso').length;

function cantosDe(mueble: Mueble, material: Material, visibles: Cantos): Cantos {
  if (!material.admiteCanto) return SIN_CANTO;
  if (mueble.opciones.cantos !== 'todos' || material.tipo === 'fondo') return visibles;
  const completo = (canto: Cantos[keyof Cantos]) => (canto === 'ninguno' ? 'delgado' : canto);
  return {
    largo1: completo(visibles.largo1), largo2: completo(visibles.largo2),
    ancho1: completo(visibles.ancho1), ancho2: completo(visibles.ancho2),
  };
}

export function crearPieza({ mueble, parametros }: Contexto, datos: DatosPieza): Pieza {
  const { nombre, material } = datos;
  const cantos = cantosDe(mueble, material, datos.cantos ?? SIN_CANTO);
  const largo = redondearAbajo(datos.largo);
  const ancho = redondearAbajo(datos.ancho);
  return {
    id: `${mueble.id}:${nombre}`,
    muebleId: mueble.id,
    nombre,
    grupo: datos.grupo,
    cantidad: datos.en.length * mueble.cantidad,
    final: { largo, ancho, espesor: datos.espesor ?? material.espesor },
    corte: {
      // El canto pegado en los lados cortos alarga la pieza; el de los largos la ensancha.
      largo: redondearAbajo(largo - parametros.cg * gruesos(cantos.ancho1, cantos.ancho2)),
      ancho: redondearAbajo(ancho - parametros.cg * gruesos(cantos.largo1, cantos.largo2)),
    },
    cantos,
    materialId: material.id,
    puedeGirar: !material.conVeta,
    veta: datos.veta ?? 'largo',
    orientacion: datos.orientacion,
    posicion: datos.en,
  };
}
