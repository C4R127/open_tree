import type { Comercial, Taller } from '../motor/tipos';
import { CORREDERAS } from './parametros';

export const COMERCIAL_INICIAL: Comercial = {
  moneda: 'S/',
  cobro: 'plancha',
  margen: 30,
  impuesto: 18,
  merma: 15,
  plazo: 'Por acordar',
  vigencia: '15 días',
};

export const TALLER_INICIAL: Taller = { nombre: '', contacto: '' };

/** Margen máximo: con 100 % el precio sería infinito. */
export const MARGEN_MAXIMO = 95;

/** Precios de cantos y herrajes que se cargan en Configuración. La clave es la que usa el motor. */
export const PRECIOS: { clave: string; nombre: string; por: string }[] = [
  { clave: 'canto-grueso', nombre: 'Canto grueso', por: 'metro' },
  { clave: 'canto-delgado', nombre: 'Canto delgado', por: 'metro' },
  { clave: 'bisagra', nombre: 'Bisagra', por: 'unidad' },
  { clave: 'jalador', nombre: 'Jalador', por: 'unidad' },
  { clave: 'pata', nombre: 'Pata regulable', por: 'unidad' },
  { clave: 'soporte-repisa', nombre: 'Soporte de repisa', por: 'unidad' },
  { clave: 'soporte-colgar', nombre: 'Soporte de colgar', por: 'unidad' },
  { clave: 'tornillo', nombre: 'Tornillo de armado', por: 'unidad' },
  { clave: 'tubo', nombre: 'Tubo de colgar', por: 'metro' },
  { clave: 'soporte-tubo', nombre: 'Soporte de tubo', por: 'unidad' },
  { clave: 'kit-corredizo', nombre: 'Kit corredizo', por: 'kit' },
  ...CORREDERAS.map((largo) => ({ clave: `corredera-${largo}`, nombre: `Corredera ${largo} mm`, por: 'par' })),
];
