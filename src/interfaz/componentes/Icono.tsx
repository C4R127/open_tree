import { ICONOS, type NombreIcono } from './iconos';

/** Icono decorativo: el texto o la etiqueta del botón dice qué hace. */
export const Icono = ({ nombre, className = 'size-[18px]' }: { nombre: NombreIcono; className?: string }) => (
  <svg viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true" className={`shrink-0 ${className}`}>
    <path d={ICONOS[nombre]} />
  </svg>
);
