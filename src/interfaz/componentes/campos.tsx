import { useId, useState, type ReactNode } from 'react';
import type { Material } from '../../motor/tipos';
import { leerNumero } from '../numero';

interface PropsEtiqueta {
  etiqueta: string;
  ayuda?: string;
  /** Solo para lector de pantalla: en una tabla, la fila ya dice qué es. */
  etiquetaOculta?: boolean;
}

const Etiqueta = ({ etiqueta, ayuda, etiquetaOculta, id }: PropsEtiqueta & { id: string }) => (
  <span className={etiquetaOculta ? 'sr-only' : 'flex items-baseline justify-between gap-2'}>
    <label htmlFor={id} className="text-etiqueta">{etiqueta}</label>
    {ayuda && <span className="text-right text-chico text-tinta-2">{ayuda}</span>}
  </span>
);

export function CampoTexto({
  etiqueta, ayuda, valor, alCambiar, multilinea = false,
}: PropsEtiqueta & { valor: string; alCambiar: (v: string) => void; multilinea?: boolean }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Etiqueta id={id} etiqueta={etiqueta} ayuda={ayuda} />
      {multilinea ? (
        <textarea id={id} rows={3} className="campo texto" value={valor} onChange={(e) => alCambiar(e.target.value)} />
      ) : (
        <input id={id} type="text" className="campo texto" value={valor} onChange={(e) => alCambiar(e.target.value)} />
      )}
    </div>
  );
}

interface PropsNumero extends PropsEtiqueta {
  valor: number;
  alCambiar: (valor: number) => void;
  unidad: string;
  /** Teclado sin decimales, para cantidades. */
  entero?: boolean;
  /** Entiende "1,800" como mil ochocientos. */
  miles?: boolean;
  esValido?: (valor: number) => boolean;
  /** No entrega valores inválidos: avisa y conserva el último válido. */
  soloValidos?: boolean;
  alEnfocar?: (enfocado: boolean) => void;
}

const aTexto = (valor: number) => (Number.isNaN(valor) ? '' : String(valor));

export function CampoNumero({
  etiqueta, ayuda, etiquetaOculta, valor, alCambiar, unidad, entero, miles, soloValidos, alEnfocar, esValido = (v) => v > 0,
}: PropsNumero) {
  const id = useId();
  const [texto, setTexto] = useState(aTexto(valor));
  const [anterior, setAnterior] = useState(valor);
  // Si el valor cambia desde fuera (otro mueble, restablecer), el texto lo sigue.
  if (!Object.is(anterior, valor)) {
    setAnterior(valor);
    if (!Object.is(leerNumero(texto, { miles }), valor)) setTexto(aTexto(valor));
  }

  const valido = esValido(leerNumero(texto, { miles }));
  const mensaje = soloValidos && !valido;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Etiqueta id={id} etiqueta={etiqueta} ayuda={ayuda} etiquetaOculta={etiquetaOculta} />
      <span className="relative flex items-center">
        <input
          id={id}
          type="text"
          inputMode={entero ? 'numeric' : 'decimal'}
          autoComplete="off"
          className="campo pr-12 font-mono font-semibold tabular-nums"
          value={texto}
          aria-invalid={!valido}
          aria-describedby={`${id}-unidad${mensaje ? ` ${id}-error` : ''}`}
          onFocus={(e) => {
            e.target.select();
            alEnfocar?.(true);
          }}
          onBlur={() => {
            alEnfocar?.(false);
            if (soloValidos && !valido) setTexto(aTexto(valor));
          }}
          onChange={(e) => {
            setTexto(e.target.value);
            const nuevo = leerNumero(e.target.value, { miles });
            if (!soloValidos || esValido(nuevo)) alCambiar(nuevo);
          }}
        />
        <span id={`${id}-unidad`} className="pointer-events-none absolute right-3 font-mono text-cifra-chica text-tinta-2">{unidad}</span>
        {mensaje && (
          // Flota: si empujara la página, al desaparecer movería el botón que se está pulsando.
          <span id={`${id}-error`} className="absolute top-full right-0 left-0 z-10 mt-1 rounded-sm border border-error bg-papel px-2 py-1 text-chico text-error">
            No es un valor válido. Se sigue usando {aTexto(valor)}.
          </span>
        )}
      </span>
    </div>
  );
}

export function CampoLista({
  etiqueta, ayuda, valor, alCambiar, children,
}: PropsEtiqueta & { valor: string; alCambiar: (v: string) => void; children: ReactNode }) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <Etiqueta id={id} etiqueta={etiqueta} ayuda={ayuda} />
      <select id={id} className="campo" value={valor} onChange={(e) => alCambiar(e.target.value)}>{children}</select>
    </div>
  );
}

export const nombreMaterial = (m: Material) => `${m.nombre} ${m.espesor} mm · ${m.color}`;

export function CampoMaterial({
  etiqueta, valor, alCambiar, materiales, tipo,
}: { etiqueta: string; valor: string; alCambiar: (id: string) => void; materiales: Material[]; tipo: Material['tipo'] }) {
  const elegido = materiales.find((m) => m.id === valor);
  return (
    <CampoLista etiqueta={etiqueta} valor={valor} alCambiar={alCambiar}>
      {!elegido && <option value={valor} disabled>Material no disponible</option>}
      {materiales
        .filter((m) => m === elegido || (m.activo && m.tipo === tipo))
        .map((m) => (
          <option key={m.id} value={m.id}>
            {nombreMaterial(m)}{m.activo ? '' : ' (desactivado)'}
          </option>
        ))}
    </CampoLista>
  );
}

export const Casilla = ({ etiqueta, valor, alCambiar }: { etiqueta: string; valor: boolean; alCambiar: (v: boolean) => void }) => (
  <label className="inline-flex min-h-10 items-center gap-2">
    <input type="checkbox" checked={valor} onChange={(e) => alCambiar(e.target.checked)} />
    <span>{etiqueta}</span>
  </label>
);

export function Segmentos<T extends string>({
  etiqueta, valor, opciones, alCambiar,
}: { etiqueta: string; valor: T; opciones: readonly (readonly [T, string])[]; alCambiar: (v: T) => void }) {
  return (
    <div role="group" aria-label={etiqueta} className="inline-flex max-w-full self-start rounded-sm border border-linea bg-fondo p-1">
      {opciones.map(([clave, nombre]) => (
        <button
          key={clave}
          type="button"
          aria-pressed={valor === clave}
          onClick={() => alCambiar(clave)}
          className={`min-h-8 rounded-xs px-3 py-1 text-etiqueta-chica transition-colors ${
            valor === clave ? 'bg-primario text-sobre-primario' : 'text-tinta-2 hover:text-tinta'
          }`}
        >
          {nombre}
        </button>
      ))}
    </div>
  );
}
