import { useSyncExternalStore } from 'react';

export const PANTALLAS = ['inicio', 'configurar', 'piezas', 'plano', 'herrajes', 'cotizacion', 'configuracion'] as const;
export type Pantalla = (typeof PANTALLAS)[number];

const leer = (): Pantalla => PANTALLAS.find((p) => location.hash === `#${p}`) ?? 'inicio';
const suscribir = (avisar: () => void) => {
  addEventListener('hashchange', avisar);
  return () => removeEventListener('hashchange', avisar);
};

/** Pantalla según la dirección, para que el botón Atrás funcione. */
export const usePantalla = () => useSyncExternalStore(suscribir, leer);
export const irA = (pantalla: Pantalla) => {
  location.hash = pantalla;
};
