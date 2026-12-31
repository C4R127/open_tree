export type Eje = 'largo' | 'alto' | 'ancho';

/** Dibujo que explica qué es largo, alto y ancho. Resalta la medida que se está escribiendo. */
export function DiagramaEjes({ eje, interior }: { eje?: Eje; interior?: { Li?: number; Pc?: number } }) {
  const color = (e: Eje) => (eje === e ? 'var(--color-acento)' : 'var(--color-tinta)');
  const grosor = (e: Eje) => (eje === e ? 2.2 : 1.2);
  const texto = { fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600 };
  return (
    <figure className="esquinas flex flex-col gap-1 p-3">
      <figcaption className="font-mono text-cifra-chica text-tinta-2">EJES · MM</figcaption>
      <svg viewBox="0 0 206 142" className="mx-auto w-full max-w-60" role="img" aria-label="Largo es el frente de izquierda a derecha, alto es la vertical y ancho es la profundidad">
        <g stroke="var(--color-tinta)" strokeWidth="1.2" strokeLinejoin="round">
          <path d="M35 40h80v75H35z" fill="var(--color-papel)" />
          <path d="M115 40l30-18v75l-30 18z" fill="var(--color-papel-3)" />
          <path d="M35 40l30-18h80l-30 18z" fill="var(--color-papel-2)" />
        </g>
        <g stroke={color('largo')} fill={color('largo')}>
          <path d="M35 124h80" strokeWidth={grosor('largo')} />
          <text x="75" y="137" textAnchor="middle" stroke="none" style={texto}>L · Largo</text>
        </g>
        <g stroke={color('alto')} fill={color('alto')}>
          <path d="M25 40v75" strokeWidth={grosor('alto')} />
          <text x="16" y="78" textAnchor="middle" stroke="none" style={texto} transform="rotate(-90 16 78)">H · Alto</text>
        </g>
        <g stroke={color('ancho')} fill={color('ancho')}>
          <path d="M123 121l30-18" strokeWidth={grosor('ancho')} />
          <text x="142" y="127" stroke="none" style={texto}>A · Ancho</text>
        </g>
      </svg>
      {interior && <p className="text-center text-chico text-tinta-2">
        Interior: <strong className="font-mono text-tinta">{interior.Li ?? '–'}</strong> de largo y{' '}
        <strong className="font-mono text-tinta">{interior.Pc ?? '–'}</strong> de profundidad
      </p>}
    </figure>
  );
}
