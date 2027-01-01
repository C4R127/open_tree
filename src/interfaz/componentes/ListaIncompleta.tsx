import type { MuebleCalculado } from '../../costos/herrajes';

export const tieneError = ({ resultado }: MuebleCalculado) => resultado.avisos.some((a) => a.nivel === 'error');

/** Avisa si algún mueble con errores quedó fuera de la lista. */
export function ListaIncompleta({ muebles, falta }: { muebles: MuebleCalculado[]; falta: string }) {
  const conError = muebles.filter(tieneError);
  if (!conError.length) return null;
  return (
    <p role="alert" className="rounded-sm border border-error bg-error-suave px-3 py-2 text-sobre-error-suave">
      Lista incompleta: {conError.map((m) => `«${m.mueble.nombre}»`).join(', ')} tiene errores y {falta}.{' '}
      <a href="#configurar" className="font-semibold underline underline-offset-2">Corregir</a>
    </p>
  );
}
