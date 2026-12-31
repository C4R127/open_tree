import { useEffect, useRef, useState } from 'react';
import { calcularPlano, type Plano } from '../corte/optimizador';
import type { Solicitud } from '../corte/trabajador';
import Trabajador from '../corte/trabajador?worker&inline';

const VACIO: Plano = { grupos: [], aMedida: 0 };

/** Calcula el plano fuera de la página. Si llegan varios cambios seguidos, solo atiende el último. */
export function usePlano({ muebles, configuracion }: Solicitud): { plano: Plano; calculando: boolean } {
  const [plano, setPlano] = useState(VACIO);
  const [calculando, setCalculando] = useState(false);
  const enviar = useRef<(s: Solicitud) => void>(undefined);

  useEffect(() => {
    let trabajador: Worker | undefined;
    let enCurso: Solicitud | undefined;
    let pendiente: Solicitud | undefined;

    const terminar = (resultado: Plano) => {
      enCurso = undefined;
      if (pendiente) {
        const siguiente = pendiente;
        pendiente = undefined;
        empezar(siguiente);
        return;
      }
      setPlano(resultado);
      setCalculando(false);
    };
    const empezar = (solicitud: Solicitud) => {
      enCurso = solicitud;
      if (trabajador) trabajador.postMessage(solicitud);
      else terminar(calcularPlano(solicitud.muebles, solicitud.configuracion));
    };
    /** Sin trabajador (algunos navegadores lo bloquean), se calcula en la página. */
    const seguirEnLaPagina = () => {
      trabajador?.terminate();
      trabajador = undefined;
      const solicitud = pendiente ?? enCurso;
      pendiente = undefined;
      if (solicitud) empezar(solicitud);
    };

    try {
      trabajador = new Trabajador();
      trabajador.onmessage = ({ data }: MessageEvent<Plano>) => terminar(data);
      trabajador.onerror = (e) => {
        e.preventDefault();
        seguirEnLaPagina();
      };
    } catch {
      trabajador = undefined;
    }

    enviar.current = (solicitud) => {
      setCalculando(true);
      if (enCurso) pendiente = solicitud;
      else empezar(solicitud);
    };
    return () => trabajador?.terminate();
  }, []);

  useEffect(() => enviar.current?.({ muebles, configuracion }), [muebles, configuracion]);
  return { plano, calculando };
}
