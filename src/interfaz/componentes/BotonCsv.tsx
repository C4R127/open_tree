import { generarCsv } from '../../exportar/csv';
import { descargar, nombreArchivo } from '../descargar';
import { useEstado, type MuebleCalculado } from '../estado';
import { Icono } from './Icono';

const tieneError = ({ resultado }: MuebleCalculado) => resultado.avisos.some((a) => a.nivel === 'error');

/** No exporta si algún mueble tiene errores: al archivo le faltarían piezas sin que se note. */
export function BotonCsv({ muebles, nombre }: { muebles: MuebleCalculado[]; nombre: string }) {
  const { configuracion } = useEstado();
  const conError = muebles.some(tieneError);
  return (
    <button
      type="button"
      className="boton boton-primario"
      disabled={conError || !muebles.length}
      title={conError ? 'Corrige los errores para exportar' : undefined}
      onClick={() =>
        descargar(
          `${nombreArchivo(nombre)}-piezas.csv`,
          generarCsv(muebles.map(({ mueble, resultado }) => ({ mueble, piezas: resultado.piezas })), configuracion),
          'text/csv;charset=utf-8',
        )
      }
    >
      <Icono nombre="download" /> Exportar CSV
    </button>
  );
}
