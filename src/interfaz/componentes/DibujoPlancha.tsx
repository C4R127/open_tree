import { useEffect, useRef, useState } from 'react';
import type { Plancha } from '../../corte/optimizador';
import { medida } from '../textos';

interface Props {
  plancha: Plancha;
  tamano: { largo: number; ancho: number };
  refilado: number;
  elegida?: string;
  alElegir: (id: string) => void;
  descripcion: string;
}

/** Tamaño del texto en pantalla, en px, sin importar la escala del dibujo. */
const TEXTO = 11;

/** Plancha a escala. Las piezas también están en la lista, que es la vía para teclado y lector de pantalla. */
export function DibujoPlancha({ plancha, tamano, refilado, elegida, alElegir, descripcion }: Props) {
  const ref = useRef<SVGSVGElement>(null);
  const [ancho, setAncho] = useState(600);
  useEffect(() => {
    const observador = new ResizeObserver(([e]) => e && e.contentRect.width > 0 && setAncho(e.contentRect.width));
    observador.observe(ref.current!);
    return () => observador.disconnect();
  }, []);

  const px = tamano.largo / ancho;
  const letra = TEXTO * px;
  const cabe = (texto: string, espacio: number) => texto.length * letra * 0.6 < espacio - 4 * px;

  return (
    <svg ref={ref} viewBox={`${-px} ${-px} ${tamano.largo + 2 * px} ${tamano.ancho + 2 * px}`} role="img" aria-label={descripcion} className="block w-full">
      <defs>
        <pattern id="rayas" width={8 * px} height={8 * px} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width={8 * px} height={8 * px} fill="var(--color-papel-3)" />
          <path d={`M0 0V${8 * px}`} stroke="var(--color-linea)" strokeWidth={2 * px} />
        </pattern>
      </defs>
      <rect width={tamano.largo} height={tamano.ancho} fill="var(--color-papel)" stroke="var(--color-tinta)" strokeWidth={1.5 * px} />
      <rect
        x={refilado} y={refilado} width={tamano.largo - 2 * refilado} height={tamano.ancho - 2 * refilado}
        fill="none" stroke="var(--color-linea)" strokeWidth={px} strokeDasharray={`${4 * px} ${3 * px}`}
      />
      {plancha.retazos.map((r) => (
        <g key={`${r.x},${r.y}`}>
          <rect x={r.x} y={r.y} width={r.largo} height={r.ancho} fill={r.util ? 'url(#rayas)' : 'var(--color-papel-2)'} />
          {r.util && cabe(medida(r), r.largo) && (
            <text
              x={r.x + r.largo / 2} y={r.y + r.ancho / 2 + letra / 3} fontSize={letra} textAnchor="middle" fill="var(--color-tinta-2)"
              stroke="var(--color-papel-3)" strokeWidth={4 * px} paintOrder="stroke" fontFamily="var(--font-mono)"
            >
              {medida(r)}
            </text>
          )}
        </g>
      ))}
      {plancha.piezas.map((p) => {
        const activa = p.id === elegida;
        const deLado = p.ancho > p.largo && !cabe(p.nombre, p.largo);
        const [espacio, fondo] = deLado ? [p.ancho, p.largo] : [p.largo, p.ancho];
        const conNombre = cabe(p.nombre, espacio) && fondo > letra * 1.2;
        const conMedida = conNombre && cabe(medida(p.corte), espacio) && fondo > letra * 2.7;
        const [cx, cy] = [p.x + p.largo / 2, p.y + p.ancho / 2];
        return (
          <g key={p.id} onClick={() => alElegir(p.id)} className="cursor-pointer">
            <title>{`${p.nombre}, ${p.mueble}: ${medida(p.corte)} mm${p.girada ? ', girada' : ''}`}</title>
            <rect
              x={p.x} y={p.y} width={p.largo} height={p.ancho}
              fill={activa ? 'var(--color-acento-suave)' : 'var(--color-papel)'}
              stroke={activa ? 'var(--color-acento)' : 'var(--color-tinta)'} strokeWidth={(activa ? 2 : 1) * px}
            />
            {conNombre && (
              <text
                x={cx} y={cy + letra * (conMedida ? -0.2 : 0.35)} fontSize={letra} textAnchor="middle" fontWeight="600"
                fill="var(--color-tinta)" transform={deLado ? `rotate(-90 ${cx} ${cy})` : undefined}
              >
                {p.nombre}
                {conMedida && (
                  <tspan x={cx} dy={letra * 1.2} fontWeight="500" fontFamily="var(--font-mono)" fill={activa ? 'var(--color-acento)' : 'var(--color-tinta-2)'}>
                    {medida(p.corte)}
                  </tspan>
                )}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
