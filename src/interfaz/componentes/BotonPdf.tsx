import { useState } from 'react';
import { descargar } from '../descargar';
import { useEstado } from '../estado';
import { nombreArchivo } from '../descargar';
import { Icono } from './Icono';
import { tieneError } from './ListaIncompleta';

/** Crea el PDF al pulsar. La librería se descarga en ese momento, no antes. */
export function BotonPdf({
  texto, archivo, crear, principal = false, motivo,
}: { texto: string; archivo: string; crear: () => Promise<Uint8Array>; principal?: boolean; /** Por qué no se puede crear ahora. */ motivo?: string }) {
  const [estado, setEstado] = useState<'listo' | 'creando' | 'fallo'>('listo');
  return (
    <span className="flex flex-col gap-1">
      <button
        type="button"
        className={`boton ${principal ? 'boton-primario' : ''}`}
        disabled={estado === 'creando' || motivo !== undefined}
        title={motivo}
        onClick={async () => {
          setEstado('creando');
          try {
            descargar(`${nombreArchivo(archivo)}.pdf`, await crear(), 'application/pdf');
            setEstado('listo');
          } catch {
            setEstado('fallo');
          }
        }}
      >
        <Icono nombre="picture_as_pdf" /> {estado === 'creando' ? 'Creando PDF…' : texto}
      </button>
      {estado === 'fallo' && <span role="alert" className="text-chico text-error">No se pudo crear el PDF. Inténtalo otra vez.</span>}
    </span>
  );
}

export function BotonPdfTaller() {
  const { proyecto, muebles, plano, calculando, configuracion } = useEstado();
  const motivo = !muebles.length
    ? 'El proyecto no tiene muebles'
    : muebles.some(tieneError)
      ? 'Corrige los errores para crear el PDF'
      : calculando
        ? 'Calculando el plano'
        : undefined;
  return (
    <BotonPdf
      texto="PDF de taller"
      archivo={`${proyecto?.nombre} taller`}
      motivo={motivo}
      crear={async () => (await import('../../exportar/pdf/taller')).pdfTaller({ proyecto: proyecto!, muebles, plano, configuracion, fecha: new Date() })}
    />
  );
}
