import { useEffect, useRef, type ReactNode } from 'react';
import type { Aviso } from '../../motor/tipos';
import { Icono } from './Icono';

export const Cabecera = ({ titulo, marca, detalle, children }: { titulo: string; marca?: ReactNode; detalle: string; children?: ReactNode }) => (
  <header className="flex flex-wrap items-center justify-between gap-3 border-b border-linea pb-3">
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-titulo text-pantalla">{titulo}</h1>
        {marca}
      </div>
      <p className="text-chico text-tinta-2">{detalle}</p>
    </div>
    {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
  </header>
);

export const Marca = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <span className={`rounded-xs border border-linea bg-papel px-2 py-1 font-mono text-cifra-chica uppercase ${className}`}>{children}</span>
);

export const Acordeon = ({ numero, titulo, resumen, children }: { numero: string; titulo: string; resumen: string; children: ReactNode }) => (
  <details open className="panel group">
    <summary className="flex items-center justify-between gap-3 rounded-md px-4 py-3 select-none hover:bg-papel-2">
      <span className="flex items-center gap-2">
        <span className="font-mono text-cifra-chica text-tinta-2">{numero}</span>
        <h2 className="font-titulo text-titulo">{titulo}</h2>
      </span>
      <span className="flex items-center gap-3">
        <span className="text-right font-mono text-cifra-chica tabular-nums">{resumen}</span>
        <Icono nombre="keyboard_arrow_down" className="size-[18px] text-tinta-2 transition-transform group-open:rotate-180" />
      </span>
    </summary>
    <div className="flex flex-col gap-3 border-t border-linea px-4 pt-3 pb-4">{children}</div>
  </details>
);

export const Cifra = ({ etiqueta, valor, detalle }: { etiqueta: string; valor: string; detalle?: string }) => (
  <article className="panel flex flex-col justify-between gap-1 p-3">
    <h3 className="text-etiqueta-chica text-tinta-2">{etiqueta}</h3>
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className="font-mono text-cifra tabular-nums">{valor}</span>
      {detalle && <span className="text-chico text-tinta-2">{detalle}</span>}
    </p>
  </article>
);

/** Errores y advertencias de un mueble. Se anuncian al lector de pantalla al cambiar. */
export const Avisos = ({ avisos }: { avisos: Aviso[] }) => (
  <div aria-live="polite" className="flex flex-col gap-2 empty:hidden">
    {avisos.map(({ nivel, codigo, titulo, mensaje }) => (
      <div
        key={`${codigo}${titulo}`}
        className={`flex gap-2 rounded-sm border px-3 py-2 ${
          nivel === 'error' ? 'border-error bg-error-suave text-sobre-error-suave' : 'border-aviso bg-aviso-suave text-sobre-aviso-suave'
        }`}
      >
        <Icono nombre={nivel === 'error' ? 'error' : 'warning'} className="mt-0.5 size-[18px]" />
        <p>
          <strong className="block text-etiqueta">{titulo}</strong>
          <span className="text-chico">{mensaje}</span>
        </p>
      </div>
    ))}
  </div>
);

export function Dialogo({ titulo, alCerrar, children }: { titulo: string; alCerrar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialogo = ref.current;
    dialogo?.showModal();
    return () => dialogo?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        alCerrar();
      }}
      className="panel m-auto w-[min(26rem,calc(100vw-2rem))] p-5 text-tinta"
    >
      <div className="flex flex-col gap-4">
        <h2 className="font-titulo text-seccion">{titulo}</h2>
        {children}
      </div>
    </dialog>
  );
}

export const Confirmar = ({
  titulo, mensaje, accion, alAceptar, alCerrar,
}: { titulo: string; mensaje: string; accion: string; alAceptar: () => void; alCerrar: () => void }) => (
  <Dialogo titulo={titulo} alCerrar={alCerrar}>
    <p>{mensaje}</p>
    <div className="flex justify-end gap-2">
      <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
      <button
        type="button"
        className="boton boton-peligro"
        onClick={() => {
          alCerrar();
          alAceptar();
        }}
      >
        {accion}
      </button>
    </div>
  </Dialogo>
);
