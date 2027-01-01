import { useEffect, useState, type RefObject } from 'react';

interface Tamano {
  ancho: number;
  alto: number;
}

/** Tamaño en pantalla de un elemento, en px, al día cuando cambia. */
export function useTamano(ref: RefObject<Element | null>, inicial: Tamano): Tamano {
  const [tamano, setTamano] = useState(inicial);
  useEffect(() => {
    const observador = new ResizeObserver(([e]) => {
      if (e && e.contentRect.width > 0) setTamano({ ancho: e.contentRect.width, alto: e.contentRect.height });
    });
    observador.observe(ref.current!);
    return () => observador.disconnect();
  }, [ref]);
  return tamano;
}
