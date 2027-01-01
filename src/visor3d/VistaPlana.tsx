import { useRef } from 'react';
import { useTamano } from '../interfaz/useTamano';
import { cajasDePieza } from '../motor/posicion';
import type { Medidas, Pieza } from '../motor/tipos';
import { proyectar, tamanoDeVista, type VistaPlana as Vista } from './proyeccion';

interface Props {
  vista: Vista;
  piezas: Pieza[];
  medidas: Medidas;
  elegida?: string;
  alElegir: (id: string) => void;
}

/** Margen para las cotas y tamaño del texto, en px de pantalla. */
const MARGEN = 30;
const TEXTO = 11;

/** Vista frontal, lateral o superior a escala, con cotas del mueble y de la pieza elegida. */
export function VistaPlana({ vista, piezas, medidas, elegida, alElegir }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const pantalla = useTamano(ref, { ancho: 340, alto: 300 });
  const total = tamanoDeVista(vista, medidas);
  // Milímetros del mueble por cada píxel de pantalla.
  const px = Math.max(total.ancho / (pantalla.ancho - 2 * MARGEN), total.alto / (pantalla.alto - 2 * MARGEN));
  const [w, h] = [pantalla.ancho * px, pantalla.alto * px];

  const formas = proyectar(piezas.flatMap((pieza) => cajasDePieza(pieza).map((caja) => ({ ...caja, pieza }))), vista, medidas);
  const marcada = formas.findLast(({ caja }) => caja.pieza.id === elegida);

  return (
    <svg
      ref={ref}
      viewBox={`${(total.ancho - w) / 2} ${(total.alto - h) / 2} ${w} ${h}`}
      role="img"
      aria-label={`Vista ${vista}: ${total.ancho} × ${total.alto} mm`}
      className="block size-full"
    >
      {formas.map(({ caja, rect }, i) => (
        <rect
          key={i} x={rect.x} y={rect.y} width={rect.ancho} height={rect.alto} data-pieza={caja.pieza.nombre}
          fill={caja.pieza.grupo === 'cuerpo' ? 'var(--color-papel-2)' : 'var(--color-papel)'}
          stroke="var(--color-tinta)" strokeWidth={px} className="cursor-pointer" onClick={() => alElegir(caja.pieza.id)}
        >
          <title>{caja.pieza.nombre}</title>
        </rect>
      ))}
      <rect width={total.ancho} height={total.alto} fill="none" stroke="var(--color-tinta-2)" strokeWidth={px} strokeDasharray={`${4 * px} ${3 * px}`} pointerEvents="none" />
      {formas.filter(({ caja }) => caja.pieza.id === elegida).map(({ rect }, i) => (
        // Encima de todo, para que se vea aunque otra pieza la tape.
        <rect key={i} x={rect.x} y={rect.y} width={rect.ancho} height={rect.alto} fill="var(--color-acento)" fillOpacity="0.18" stroke="var(--color-acento)" strokeWidth={2 * px} pointerEvents="none" />
      ))}
      <Cota px={px} desde={0} hasta={total.ancho} en={total.alto + 14 * px} />
      <Cota px={px} desde={0} hasta={total.alto} en={-14 * px} vertical />
      {marcada && (
        <g className="text-acento">
          <Cota px={px} desde={marcada.rect.x} hasta={marcada.rect.x + marcada.rect.ancho} en={-10 * px} acento />
          <Cota px={px} desde={marcada.rect.y} hasta={marcada.rect.y + marcada.rect.alto} en={total.ancho + 10 * px} vertical acento />
        </g>
      )}
    </svg>
  );
}

/** Línea de cota con sus topes y la medida. Las horizontales de arriba llevan el texto encima. */
function Cota({ px, desde, hasta, en, vertical = false, acento = false }: { px: number; desde: number; hasta: number; en: number; vertical?: boolean; acento?: boolean }) {
  const color = acento ? 'var(--color-acento)' : 'var(--color-tinta)';
  const medio = (desde + hasta) / 2;
  const tope = 4 * px;
  const fuera = (acento ? -4 : 12) * px;
  const linea = vertical
    ? `M${en} ${desde}V${hasta}M${en - tope} ${desde}h${2 * tope}M${en - tope} ${hasta}h${2 * tope}`
    : `M${desde} ${en}H${hasta}M${desde} ${en - tope}v${2 * tope}M${hasta} ${en - tope}v${2 * tope}`;
  const [x, y] = vertical ? [en + (acento ? 12 : -4) * px, medio] : [medio, en + fuera];
  return (
    <g pointerEvents="none">
      <path d={linea} stroke={color} strokeWidth={px} fill="none" />
      <text
        x={x} y={y} fontSize={TEXTO * px} fontWeight="600" fontFamily="var(--font-mono)" textAnchor="middle" fill={color}
        stroke="var(--color-fondo)" strokeWidth={3 * px} paintOrder="stroke" transform={vertical ? `rotate(-90 ${x} ${y})` : undefined}
      >
        {Math.round((hasta - desde) * 10) / 10}
      </text>
    </g>
  );
}
