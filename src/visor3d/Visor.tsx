import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { Casilla, Segmentos } from '../interfaz/componentes/campos';
import { medida } from '../interfaz/textos';
import type { MuebleCalculado } from '../interfaz/estado';
import { VistaPlana } from './VistaPlana';
import type { VistaPlana as Vista } from './proyeccion';

const Escena = lazy(() => import('./Escena'));

/** Se comprueba una vez: crear un contexto 3D es costoso. */
let soporta3d: boolean | undefined;
const hay3d = () => (soporta3d ??= document.createElement('canvas').getContext('webgl2') !== null);

const ACERCAMIENTOS = [1, 1.5, 2.2, 3.2];

interface Props {
  actual: MuebleCalculado;
  /** Id de la pieza resaltada, el mismo de la tabla. */
  elegida?: string;
  alElegir: (id?: string) => void;
}

/** Mueble en 3D o en vistas planas con cotas. Lee las mismas piezas que la tabla. */
export function Visor({ actual: { mueble, resultado }, elegida, alElegir }: Props) {
  const [vista, setVista] = useState<'3d' | Vista>(() => (hay3d() ? '3d' : 'frontal'));
  const [despiece, setDespiece] = useState(0);
  const [ocultar, setOcultar] = useState(false);
  const [nivel, setNivel] = useState(0);

  const conFrentes = resultado.piezas.some((p) => p.grupo === 'frentes');
  const piezas = ocultar ? resultado.piezas.filter((p) => p.grupo !== 'frentes') : resultado.piezas;
  const pieza = resultado.piezas.find((p) => p.id === elegida);
  const comun = { piezas, medidas: resultado.medidas, elegida: pieza?.id, alElegir };

  return (
    <section aria-label={`Modelo de ${mueble.nombre}`} className="esquinas flex flex-col gap-2 p-3">
      <Segmentos
        etiqueta="Vista"
        valor={vista}
        opciones={[['3d', '3D'], ['frontal', 'Frontal'], ['lateral', 'Lateral'], ['superior', 'Superior']]}
        alCambiar={setVista}
      />
      <div className="relative h-72 sm:h-80">
        {vista !== '3d' ? (
          <VistaPlana vista={vista} {...comun} />
        ) : hay3d() ? (
          <SiFalla>
            <Suspense fallback={<p className="grid h-full place-items-center text-chico text-tinta-2">Preparando el modelo…</p>}>
              <Escena {...comun} despiece={despiece / 100} acercamiento={ACERCAMIENTOS[nivel]!} />
            </Suspense>
            <div className="absolute right-0 bottom-0 flex gap-1">
              <button type="button" className="boton size-10 min-h-0 p-0" aria-label="Alejar" disabled={nivel === 0} onClick={() => setNivel(nivel - 1)}>−</button>
              <button type="button" className="boton size-10 min-h-0 p-0" aria-label="Acercar" disabled={nivel === ACERCAMIENTOS.length - 1} onClick={() => setNivel(nivel + 1)}>+</button>
            </div>
          </SiFalla>
        ) : (
          <Sin3d />
        )}
      </div>

      {vista === '3d' && (
        <label className="flex items-center gap-3 border-t border-linea pt-2">
          <span className="text-etiqueta-chica">Despiece</span>
          <input type="range" min="0" max="100" value={despiece} onChange={(e) => setDespiece(Number(e.target.value))} className="min-h-8 flex-1 accent-acento" />
          <span className="w-12 text-right font-mono text-cifra-chica text-tinta-2 tabular-nums">{despiece} %</span>
        </label>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        {conFrentes && <Casilla etiqueta="Ocultar puertas y frentes" valor={ocultar} alCambiar={setOcultar} />}
        {pieza && (
          <button type="button" className="min-h-10 text-etiqueta-chica text-acento underline underline-offset-2" onClick={() => alElegir(undefined)}>
            Quitar selección
          </button>
        )}
      </div>
      <p aria-live="polite" className="text-chico text-tinta-2">
        {pieza ? (
          <>
            <strong className="text-tinta">{pieza.nombre}</strong>: {medida(pieza.final)} × {pieza.final.espesor} mm terminada.
          </>
        ) : vista === '3d' ? (
          'Arrastra para girar y toca una pieza para reconocerla.'
        ) : (
          'Toca una pieza para ver sus cotas. Medidas en mm.'
        )}
      </p>
    </section>
  );
}

const Sin3d = () => (
  <p className="grid h-full place-items-center px-6 text-center text-chico text-tinta-2">
    Este equipo no puede mostrar el modelo 3D ahora. Las vistas frontal, lateral y superior sí funcionan.
  </p>
);

/** Si el modelo no se puede descargar o dibujar, el resto de la pantalla sigue funcionando. */
class SiFalla extends Component<{ children: ReactNode }, { fallo: boolean }> {
  override state = { fallo: false };
  static getDerivedStateFromError = () => ({ fallo: true });
  override render = () => (this.state.fallo ? <Sin3d /> : this.props.children);
}
