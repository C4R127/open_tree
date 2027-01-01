import { useRef, useState } from 'react';
import { ErrorArchivo, escribirArchivo, leerArchivo, mismaConfiguracion, type ContenidoArchivo } from '../../exportar/archivo';
import type { Proyecto } from '../../proyecto';
import { CampoTexto } from '../componentes/campos';
import { Icono } from '../componentes/Icono';
import { Cabecera, Confirmar, Dialogo } from '../componentes/marco';
import { TarjetasMueble } from '../componentes/TiposMueble';
import { descargar, nombreArchivo } from '../descargar';
import { useEstado } from '../estado';
import { irA } from '../ruta';
import { plural } from '../../textos';

const fecha = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' });

export function PantallaInicio() {
  const estado = useEstado();
  const { proyectos, configuracionBase: configuracion, proyecto: activo } = estado;
  const entrada = useRef<HTMLInputElement>(null);
  const [nombrando, setNombrando] = useState<Proyecto | 'nuevo'>();
  const [borrando, setBorrando] = useState<Proyecto>();
  const [porDecidir, setPorDecidir] = useState<ContenidoArchivo>();
  const [error, setError] = useState('');

  const importar = (contenido: ContenidoArchivo, usarSuConfiguracion: boolean) => {
    estado.importar(contenido, usarSuConfiguracion);
    setPorDecidir(undefined);
    irA('configurar');
  };

  const leer = async (archivo: File) => {
    setError('');
    try {
      const contenido = leerArchivo(await archivo.text());
      if (mismaConfiguracion(contenido.configuracion, configuracion)) importar(contenido, false);
      else setPorDecidir(contenido);
    } catch (e) {
      setError(e instanceof ErrorArchivo ? e.message : 'No se pudo leer el archivo.');
    }
  };

  return (
    <>
      <Cabecera titulo="Inicio" detalle="Elige un mueble, escribe sus medidas en milímetros y obtén la lista de piezas para cortar.">
        <button type="button" className="boton" onClick={() => entrada.current?.click()}>
          <Icono nombre="upload" /> Abrir archivo
        </button>
        <button type="button" className="boton boton-primario" onClick={() => setNombrando('nuevo')}>
          <Icono nombre="add" /> Nuevo proyecto
        </button>
        <input
          ref={entrada}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label="Archivo de proyecto"
          onChange={(e) => {
            const archivo = e.target.files?.[0];
            // Permite volver a elegir el mismo archivo.
            e.target.value = '';
            if (archivo) void leer(archivo);
          }}
        />
      </Cabecera>

      {error && (
        <p role="alert" className="flex gap-2 rounded-sm border border-error bg-error-suave px-3 py-2 text-sobre-error-suave">
          <Icono nombre="error" /> {error}
        </p>
      )}

      {proyectos.length > 0 && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="font-titulo text-seccion">Proyectos guardados</h2>
            <p className="text-chico text-tinta-2">El archivo que descargas de un proyecto incluye tus precios y tu margen: no lo envíes a clientes.</p>
          </div>
          <ul className="panel divide-y divide-linea">
            {proyectos.toSorted((a, b) => b.modificado - a.modificado).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
                <button
                  type="button"
                  className="min-w-40 flex-1 rounded-sm py-1 text-left hover:text-acento"
                  onClick={() => {
                    estado.abrirProyecto(p.id);
                    irA('configurar');
                  }}
                >
                  <span className="block font-titulo text-titulo break-words">
                    {p.nombre}
                    {p.id === activo?.id && <span className="ml-2 font-mono text-cifra-chica text-acento">ACTIVO</span>}
                  </span>
                  <span className="text-chico text-tinta-2">{plural(p.muebles.length, 'mueble')} · {fecha.format(p.modificado)}</span>
                </button>
                <span className="flex gap-1">
                  <BotonIcono icono="edit" etiqueta={`Cambiar nombre de ${p.nombre}`} alPulsar={() => setNombrando(p)} />
                  <BotonIcono
                    icono="download"
                    etiqueta={`Descargar ${p.nombre}`}
                    alPulsar={() => descargar(`${nombreArchivo(p.nombre)}.json`, escribirArchivo(p, configuracion), 'application/json')}
                  />
                  <BotonIcono icono="delete" etiqueta={`Eliminar ${p.nombre}`} alPulsar={() => setBorrando(p)} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <div>
          <h2 className="font-titulo text-seccion">Empezar un proyecto con un mueble</h2>
          <p className="text-chico text-tinta-2">Después puedes agregar más muebles al mismo proyecto.</p>
        </div>
        <TarjetasMueble
          alElegir={(tipo) => {
            estado.crearProyecto(`Proyecto ${proyectos.length + 1}`, tipo);
            irA('configurar');
          }}
        />
      </section>


      {nombrando && (
        <DialogoNombre
          proyecto={nombrando === 'nuevo' ? undefined : nombrando}
          alCerrar={() => setNombrando(undefined)}
          alAceptar={(nombre) => {
            if (nombrando === 'nuevo') {
              estado.crearProyecto(nombre);
              irA('configurar');
            } else estado.renombrarProyecto(nombrando.id, nombre);
          }}
        />
      )}
      {borrando && (
        <Confirmar
          titulo="Eliminar proyecto"
          mensaje={`Se eliminará «${borrando.nombre}» con ${plural(borrando.muebles.length, 'mueble')}. No se puede deshacer.`}
          accion="Eliminar"
          alAceptar={() => estado.borrarProyecto(borrando.id)}
          alCerrar={() => setBorrando(undefined)}
        />
      )}
      {porDecidir && (
        <Dialogo titulo="El archivo usa otra configuración" alCerrar={() => setPorDecidir(undefined)}>
          <p>
            «{porDecidir.proyecto.nombre}» se calculó con otros materiales, parámetros o precios. Con los tuyos, las medidas pueden cambiar.
            Si usas los del archivo, reemplazan tu configuración en todos los proyectos.
          </p>
          <div className="flex flex-col gap-2">
            <button type="button" className="boton boton-primario" onClick={() => importar(porDecidir, false)}>Mantener mi configuración</button>
            <button type="button" className="boton" onClick={() => importar(porDecidir, true)}>Usar la del archivo</button>
            <button type="button" className="boton" onClick={() => setPorDecidir(undefined)}>Cancelar</button>
          </div>
        </Dialogo>
      )}
    </>
  );
}

const BotonIcono = ({ icono, etiqueta, alPulsar }: { icono: 'edit' | 'download' | 'delete'; etiqueta: string; alPulsar: () => void }) => (
  <button type="button" aria-label={etiqueta} title={etiqueta} onClick={alPulsar} className="grid size-10 place-items-center rounded-sm text-tinta-2 hover:bg-papel-2 hover:text-tinta">
    <Icono nombre={icono} />
  </button>
);

function DialogoNombre({ proyecto, alAceptar, alCerrar }: { proyecto?: Proyecto; alAceptar: (nombre: string) => void; alCerrar: () => void }) {
  const [nombre, setNombre] = useState(proyecto?.nombre ?? '');
  return (
    <Dialogo titulo={proyecto ? 'Cambiar nombre' : 'Nuevo proyecto'} alCerrar={alCerrar}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!nombre.trim()) return;
          alCerrar();
          alAceptar(nombre.trim());
        }}
      >
        <CampoTexto etiqueta="Nombre del proyecto" valor={nombre} alCambiar={setNombre} />
        <div className="flex justify-end gap-2">
          <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
          <button type="submit" className="boton boton-primario" disabled={!nombre.trim()}>{proyecto ? 'Guardar' : 'Crear'}</button>
        </div>
      </form>
    </Dialogo>
  );
}
