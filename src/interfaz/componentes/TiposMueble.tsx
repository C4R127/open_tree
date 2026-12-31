import { MUEBLES } from '../../catalogo/muebles';
import type { TipoMueble } from '../../motor/tipos';
import { Icono } from './Icono';

/** Dibujo de frente, muy simple, de cada tipo de mueble. */
const DIBUJOS: Record<TipoMueble, string> = {
  bajo: 'M8 12h48v4H8zM10 16h44v28H10zM32 16v28M13 44v6M51 44v6M28 28v5M36 28v5',
  alto: 'M8 10h48v34H8zM32 10v34M28 34v5M36 34v5',
  ropero: 'M12 4h40v46H12zM12 46h40M22 4v42M32 4v42M42 4v42M30 23v6M34 23v6',
  estante: 'M16 4h32v46H16zM16 14h32M16 24h32M16 34h32M16 45h32',
  comoda: 'M10 10h44v4H10zM12 14h40v34H12zM12 25h40M12 36h40M28 19.5h8M28 30.5h8M28 42h8',
  escritorio: 'M6 12h52v4H6zM8 16h4v32H8zM52 16h4v32h-4zM36 16h16v22H36zM36 23h16M36 30h16',
  mesa: 'M6 12h52v4H6zM10 16h5v32h-5zM49 16h5v32h-5zM15 16h34v6H15z',
};

/** Tarjetas para empezar un mueble. Las de fases futuras se ven, pero no se pueden elegir. */
export const TarjetasMueble = ({ alElegir }: { alElegir: (tipo: TipoMueble) => void }) => (
  <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
    {MUEBLES.map(({ tipo, nombre, descripcion, disponible }) => (
      <li key={tipo} className="flex">
        <button
          type="button"
          disabled={!disponible}
          onClick={() => alElegir(tipo)}
          className={`panel flex w-full flex-col items-start gap-2 p-3 text-left transition-colors ${
            disponible ? 'hover:border-primario' : 'cursor-not-allowed bg-papel-2 text-tinta-2'
          }`}
        >
          <svg viewBox="0 0 64 54" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true" className="h-16 w-full">
            <path d={DIBUJOS[tipo]} />
          </svg>
          <span className="font-titulo text-titulo">{nombre}</span>
          <span className="flex-1 text-chico text-tinta-2">{descripcion}</span>
          <span className={`flex items-center gap-1 text-etiqueta-chica ${disponible ? 'text-acento' : ''}`}>
            {disponible ? 'Elegir' : 'Próximamente'}
            <Icono nombre={disponible ? 'arrow_forward' : 'schedule'} className="size-4" />
          </span>
        </button>
      </li>
    ))}
  </ul>
);
